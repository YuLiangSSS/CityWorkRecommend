const { get, post } = require('../../utils/request')
const { normalizeCoupon, pageData } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')

const TABS = [
  { label: '可使用', value: 'UNUSED' },
  { label: '已使用', value: 'USED' },
  { label: '已过期', value: 'EXPIRED' }
]

Page({
  data: {
    tabs: TABS,
    status: 'UNUSED',
    coupons: [],
    allCoupons: [],
    loading: true,
    offline: false,
    total: 0,
    selectedCoupon: null,
    showCode: false,
    qrCells: [
      { id: 1, filled: true }, { id: 2, filled: false }, { id: 3, filled: true },
      { id: 4, filled: false }, { id: 5, filled: true }, { id: 6, filled: true },
      { id: 7, filled: true }, { id: 8, filled: false }, { id: 9, filled: true }
    ]
  },

  onLoad() {
    if (!auth.requireLogin('/pages/coupons/coupons')) return
    this.loadCoupons()
  },

  onPullDownRefresh() {
    this.loadCoupons().finally(() => wx.stopPullDownRefresh())
  },

  selectTab(e) {
    const status = e.currentTarget.dataset.status
    if (status === this.data.status) return
    this.setData({ status, coupons: [] })
    this.loadCoupons()
  },

  async loadCoupons() {
    this.setData({ loading: true })
    const status = this.data.status
    try {
      const data = await get('/users/me/coupons', { status, page: 1, size: 100 }, { silent: true })
      const all = pageData(data).records.map(normalizeCoupon)
      this.applyCoupons(all, false)
    } catch (e) {
      if (e.code === 401) return
      const all = demo.coupons.map(normalizeCoupon)
      this.applyCoupons(all, true)
    }
  },

  applyCoupons(all, offline) {
    const filtered = all.filter((c) => this.statusMatch(c.status, this.data.status))
    const decorated = filtered.map((coupon, index) => this.decorate(coupon, index))
    this.setData({
      allCoupons: all,
      coupons: decorated,
      total: decorated.length,
      loading: false,
      offline
    })
  },

  statusMatch(status, tab) {
    const s = String(status || '').toUpperCase()
    if (tab === 'UNUSED') return s === 'UNUSED' || s === 'AVAILABLE' || s === 'CLAIMED'
    if (tab === 'USED') return s === 'USED' || s === 'LOCKED'
    if (tab === 'EXPIRED') return s === 'EXPIRED'
    return true
  },

  decorate(coupon, index) {
    return Object.assign({}, coupon, {
      amountText: coupon.valueText || coupon.amountText || fmt.formatPrice(coupon.amount, false),
      valueClass: coupon.amount > 0 ? '' : 'text-value',
      conditionText: coupon.conditionText || (coupon.minSpend ? `满 ${coupon.minSpend} 元可用` : '无门槛'),
      expireText: coupon.expireTime ? `有效期至 ${fmt.formatDate(coupon.expireTime)}` : '领取后 7 天有效',
      numberText: `NO. ${String(index + 1).padStart(3, '0')}`,
      statusClass: this.data.status === 'UNUSED' ? 'usable' : (this.data.status === 'USED' ? 'used' : 'expired')
    })
  },

  openCoupon(e) {
    const id = e.currentTarget.dataset.id
    const coupon = this.data.coupons.find((c) => String(c.id) === String(id))
    if (!coupon) return
    if (coupon.statusClass === 'usable') {
      this.setData({ selectedCoupon: coupon, showCode: true })
    } else {
      wx.showToast({ title: coupon.statusClass === 'used' ? '这张券已经使用过了' : '这张券已过期', icon: 'none' })
    }
  },

  closeCode() {
    this.setData({ showCode: false })
  },

  copyCode() {
    const coupon = this.data.selectedCoupon
    if (!coupon) return
    wx.setClipboardData({
      data: coupon.code || String(coupon.id),
      success: () => wx.showToast({ title: '券码已复制', icon: 'none' })
    })
  },

  jumpMerchant() {
    const coupon = this.data.selectedCoupon
    if (!coupon || !coupon.jumpAppId) {
      wx.showToast({ title: '这张券可向商家出示券码使用', icon: 'none' })
      return
    }
    if (typeof wx.navigateToMiniProgram !== 'function') {
      wx.showToast({ title: '当前环境不支持跳转小程序', icon: 'none' })
      return
    }
    wx.navigateToMiniProgram({
      appId: coupon.jumpAppId,
      path: coupon.jumpPath || '',
      extraData: { couponCode: coupon.code || '' },
      fail: () => {
        wx.showToast({ title: '未找到商家小程序，请确认 AppID 配置', icon: 'none' })
      }
    })
  },

  async useCoupon() {
    const coupon = this.data.selectedCoupon
    if (!coupon) return
    try {
      await post(`/coupons/${coupon.couponId || coupon.id}/use`, { code: coupon.code || '' }, { loading: '核销中' })
      wx.showToast({ title: '已核销，欢迎下次再来', icon: 'none' })
      this.setData({ showCode: false })
      this.loadCoupons()
    } catch (e) { if (e.code === 401) return }
  },

  goExplore() {
    wx.navigateTo({ url: '/pages/routes/list' })
  },

  goMembership() {
    wx.navigateTo({ url: '/pages/membership/membership' })
  },

  retry() {
    this.loadCoupons()
  },

  noop() {}
})
