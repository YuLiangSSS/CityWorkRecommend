import request from './request'
import { withFallback } from './fallback'
import { clone, membershipPlans, currentUser } from '@/data/mock'
import { getMockState, updateMockState } from './mockStore'

export const couponsApi = {
  async nearby(params = {}) {
    return withFallback(
      async () => {
        const data = await request.get('/coupons/nearby', { params })
        return (data || []).map((item) => ({
          ...item,
          id: item.couponId ?? item.id,
          claimId: item.id,
          merchantName: item.merchantName || item.merchant?.name || '巷游合作商家',
          title: item.title,
          description: item.discountDesc || item.description || '',
          discount: item.discount || item.discountDesc || '专属优惠',
          threshold: item.threshold || '到店可用',
          expireAt: String(item.expireAt || '').slice(0, 10),
          claimed: Boolean(item.claimed),
          status: item.claimed ? 'CLAIMED' : 'AVAILABLE',
          coverUrl: item.coverUrl || item.merchant?.coverUrl || '',
          color: item.color || '#1F4E3D'
        }))
      },
      () => {
        const state = getMockState()
        return state.coupons.map((coupon) => ({
          ...coupon,
          claimed: state.claimedCouponIds.includes(coupon.id),
          status: state.claimedCouponIds.includes(coupon.id) ? coupon.status : 'AVAILABLE'
        }))
      }
    )
  },

  async my(status = '') {
    return withFallback(
      async () => {
        const data = await request.get('/users/me/coupons', { params: { status } })
        return (data || []).map((item) => ({
          ...item,
          id: item.couponId ?? item.id,
          claimId: item.id,
          merchantName: item.merchantName || item.merchant?.name || '巷游合作商家',
          title: item.title,
          description: item.discountDesc || item.description || '',
          discount: item.discount || item.discountDesc || '专属优惠',
          threshold: item.threshold || '到店可用',
          expireAt: String(item.expireAt || '').slice(0, 10),
          code: item.code || '',
          claimed: true,
          coverUrl: item.coverUrl || item.merchant?.coverUrl || '',
          color: item.color || '#1F4E3D'
        }))
      },
      () => {
        const state = getMockState()
        let list = state.coupons.filter((coupon) => state.claimedCouponIds.includes(coupon.id))
        if (status) list = list.filter((coupon) => coupon.status === status)
        return list
      }
    )
  },

  async claim(id) {
    return withFallback(
      () => request.post(`/coupons/${id}/claim`),
      () => {
        updateMockState((state) => {
          if (!state.claimedCouponIds.includes(Number(id))) {
            state.claimedCouponIds.push(Number(id))
            const coupon = state.coupons.find((item) => Number(item.id) === Number(id))
            if (coupon) {
              coupon.claimed = true
              coupon.status = 'UNUSED'
              coupon.code = `CW-${String(id).padStart(2, '0')}-${Date.now().toString().slice(-4)}`
            }
          }
          return state
        })
        return { success: true }
      }
    )
  },

  async use(id, code) {
    return withFallback(
      () => request.post(`/coupons/${id}/use`, { code }),
      () => {
        updateMockState((state) => {
          const coupon = state.coupons.find((item) => Number(item.id) === Number(id))
          if (coupon) coupon.status = 'USED'
          return state
        })
        return { success: true, verifiedAt: new Date().toISOString() }
      }
    )
  },

  async plans() {
    return withFallback(
      async () => {
        const data = await request.get('/membership/plans')
        return (data || []).map((plan) => ({
          ...plan,
          subtitle: plan.subtitle || `${plan.days || plan.duration || 30} 天的城市漫步权益`,
          price: Number(plan.price),
          originalPrice: Number(plan.originalPrice || Math.ceil(Number(plan.price) * 1.25 * 10) / 10),
          duration: plan.duration || `${plan.days || 30} 天`,
          benefits: plan.benefits || String(plan.perks || '').split('·').map((item) => item.trim()).filter(Boolean),
          recommended: plan.recommended ?? String(plan.id).includes('YEAR')
        }))
      },
      () => clone(membershipPlans)
    )
  },

  async createOrder(planId) {
    return withFallback(
      async () => {
        const data = await request.post('/membership/orders', { planId })
        return { ...data, orderId: data.orderId || data.id || `VIP${Date.now()}`, amount: data.amount ?? data.price ?? 0, status: 'PAID' }
      },
      () => {
        const plan = membershipPlans.find((item) => Number(item.id) === Number(planId))
        updateMockState((state) => {
          state.membership = {
            active: true,
            name: plan?.name || '巷游会员',
            expireAt: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
          }
          return state
        })
        return {
          orderId: `VIP${Date.now()}`,
          plan,
          amount: plan?.price,
          status: 'PAID',
          paidAt: new Date().toISOString()
        }
      }
    )
  },

  async myMembership() {
    return withFallback(
      async () => {
        const data = await request.get('/users/me/membership')
        const active = Boolean(data?.active ?? data?.vipLevel > 0)
        return {
          ...data,
          active,
          name: data?.name || data?.vipName || (data?.vipLevel ? `巷游会员 Lv.${data.vipLevel}` : '巷游会员'),
          expireAt: data?.expireAt || data?.vipExpireAt || ''
        }
      },
      () => clone(getMockState().membership || currentUser.membership)
    )
  },

  async merchants(params = {}) {
    return withFallback(
      () => request.get('/merchants', { params }),
      () => clone(getMockState().admin.merchants || [])
    )
  }
}

export { membershipPlans }
