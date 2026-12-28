const { get, post } = require('../../utils/request')
const { normalizePlan, pick } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')

Page({
  data: {
    plans: [],
    selectedId: '',
    selectedPlan: null,
    membership: { active: false, planName: '未开通', expireText: '' },
    loading: true,
    offline: false,
    ordering: false,
    benefits: [
      { icon: '∞', title: '组队不限次', desc: '随时发起身边的散步局' },
      { icon: '✦', title: '专属会员标识', desc: '在队伍与社区里被看见' },
      { icon: '✎', title: '自定义路线', desc: '每月 3 次，亲手规划专属路线' },
      { icon: '券', title: '每月路线券', desc: '打卡沿途的小惊喜' },
      { icon: '◎', title: '优先报名', desc: '热门路线先一步同行' }
    ]
  },

  onLoad() {
    if (!auth.requireLogin('/pages/membership/membership')) return
    this.loadAll()
  },

  onPullDownRefresh() {
    this.loadAll().finally(() => wx.stopPullDownRefresh())
  },

  async loadAll() {
    this.setData({ loading: true })
    let offline = false
    let plans = []
    try {
      const data = await get('/membership/plans', {}, { silent: true })
      const raw = Array.isArray(data) ? data : ((data && (data.records || data.list || data.plans)) || [])
      plans = (Array.isArray(raw) ? raw : []).map(normalizePlan)
    } catch (e) {
      plans = demo.membershipPlans.map(normalizePlan)
      offline = true
    }
    if (!plans.length) plans = demo.membershipPlans.map(normalizePlan)
    let membership = null
    try {
      const m = await get('/users/me/membership', {}, { silent: true })
      membership = this.normalizeMembership(m)
    } catch (e) {
      offline = true
      membership = { active: false, planName: '未开通', expireText: '' }
    }
    const selected = plans.find((p) => p.recommended) || plans[1] || plans[0]
    this.setData({
      plans: plans.map((p, index) => Object.assign({}, p, {
        selected: selected && String(p.id) === String(selected.id),
        recommended: p.recommended || index === 1,
        durationText: p.durationDays >= 365 ? '全年' : `${p.durationDays} 天`,
        dailyPrice: p.price && p.durationDays ? (p.price / p.durationDays).toFixed(2) : '',
        indexText: `0${index + 1}`
      })),
      selectedId: selected ? selected.id : '',
      selectedPlan: selected || null,
      membership,
      loading: false,
      offline
    })
  },

  normalizeMembership(data) {
    const m = data || {}
    const vipLevel = Number(m.vipLevel || 0)
    const active = vipLevel > 0 || !!(m.active || m.isVip || m.vip || (m.status && String(m.status).toUpperCase() === 'ACTIVE'))
    const expireTime = pick(m, ['expireTime', 'expiresAt', 'endTime', 'expireAt'], '')
    return {
      active,
      planName: pick(m, ['planName', 'name', 'levelName'], active ? `巷游会员 Lv.${vipLevel}` : '未开通'),
      expireTime,
      expireText: expireTime ? fmt.formatDate(expireTime) : '',
      daysLeft: pick(m, ['daysLeft', 'remainingDays'], ''),
      unlimitedTeams: !!m.unlimitedTeams
    }
  },

  selectPlan(e) {
    const id = e.currentTarget.dataset.id
    const plans = this.data.plans.map((p) => Object.assign({}, p, { selected: String(p.id) === String(id) }))
    const selected = plans.find((p) => String(p.id) === String(id))
    this.setData({ plans, selectedId: id, selectedPlan: selected })
  },

  order() {
    const plan = this.data.selectedPlan
    if (!plan || this.data.ordering) {
      if (!plan) wx.showToast({ title: '请选择会员套餐', icon: 'none' })
      return
    }
    wx.showModal({
      title: '模拟下单',
      content: `确认开通「${plan.name}」？订单金额 ¥${plan.priceText}，本次为本地模拟支付，不会产生真实扣款。`,
      confirmText: '模拟支付',
      confirmColor: '#1F4E3D',
      success: (res) => {
        if (res.confirm) this.createOrder(plan)
      }
    })
  },

  async createOrder(plan) {
    this.setData({ ordering: true })
    try {
      const data = await post('/membership/orders', { planId: plan.id }, { loading: '正在下单' })
      const orderNo = data && (data.orderId || data.orderNo || data.orderNumber || data.id)
      wx.showModal({
        title: '模拟支付成功',
        content: `「${plan.name}」已开通${orderNo ? '，订单号 ' + orderNo : ''}。会员权益即刻生效。`,
        showCancel: false,
        confirmText: '去看看权益',
        success: () => {
          this.loadAll()
        }
      })
    } catch (e) {
      if (e.code === 401) return
      wx.showModal({ title: '下单没有完成', content: e.message || '请检查本地服务后重试', showCancel: false })
    } finally {
      this.setData({ ordering: false })
    }
  },

  goProfile() {
    wx.switchTab({ url: '/pages/profile/profile' })
  },

  goCustomRoute() {
    wx.navigateTo({ url: '/pages/routes/custom' })
  },

  retry() {
    this.loadAll()
  }
})
