const auth = require('../../utils/auth')
const { STORAGE_KEYS } = require('../../utils/config')

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    agreed: false,
    loadingType: '',
    reason: '',
    showAgreement: false,
    agreementType: 'user'
  },

  onLoad(options) {
    const app = getApp()
    this.setData({
      statusBarHeight: app.globalData.statusBarHeight,
      navBarHeight: app.globalData.navBarHeight,
      reason: (options && options.reason) || ''
    })
    if (options && options.reason === 'expired') {
      wx.showToast({ title: '登录状态已过期，请重新登录', icon: 'none' })
    }
    if (auth.isLoggedIn()) {
      this.routeAfterLogin(auth.getUser() || {}, true)
    }
  },

  toggleAgreement() {
    this.setData({ agreed: !this.data.agreed })
  },

  onAuthChange(user) {
    if (auth.isLoggedIn()) this.routeAfterLogin(user || auth.getUser() || {}, true)
  },

  openAgreement(e) {
    const type = e.currentTarget.dataset.type || 'user'
    this.setData({ showAgreement: true, agreementType: type })
  },

  closeAgreement() {
    this.setData({ showAgreement: false })
  },

  noop() {},

  ensureAgreed() {
    if (!this.data.agreed) {
      wx.showToast({ title: '请先阅读并勾选用户协议与隐私政策', icon: 'none' })
      return false
    }
    return true
  },

  async onWechatLogin() {
    if (!this.ensureAgreed() || this.data.loadingType) return
    this.setData({ loadingType: 'wechat' })
    try {
      const session = await auth.wechatLogin()
      const app = getApp()
      app.saveSession(session)
      this.routeAfterLogin(session.user || {})
    } catch (err) {
      if (err && err.message) {
        wx.showToast({ title: err.message, icon: 'none', duration: 2400 })
      }
    } finally {
      this.setData({ loadingType: '' })
    }
  },

  async onDevLogin(e) {
    if (!this.ensureAgreed() || this.data.loadingType) return
    const role = e.currentTarget.dataset.role || 'USER'
    this.setData({ loadingType: role })
    try {
      const session = await auth.devLogin(role, role === 'LEADER' ? '阿岚队长' : '巷游体验官')
      const app = getApp()
      app.saveSession(session)
      this.routeAfterLogin(session.user || {})
    } catch (err) {
      if (err && err.message) {
        wx.showToast({ title: err.message, icon: 'none', duration: 2400 })
      }
    } finally {
      this.setData({ loadingType: '' })
    }
  },

  routeAfterLogin(user, silent) {
    const onboarded = wx.getStorageSync(STORAGE_KEYS.ONBOARDED)
    if (onboarded) {
      wx.switchTab({ url: '/pages/index/index' })
      return
    }
    const pages = getCurrentPages()
    const current = pages[pages.length - 1]
    if (current && current.route === 'pages/login/login') {
      wx.redirectTo({ url: '/pages/onboarding/onboarding' })
    } else if (!silent) {
      wx.navigateTo({ url: '/pages/onboarding/onboarding' })
    }
  }
})
