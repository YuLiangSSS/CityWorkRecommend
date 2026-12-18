const auth = require('./utils/auth')
const { get } = require('./utils/request')
const config = require('./utils/config')

App({
  globalData: {
    userInfo: null,
    token: '',
    location: null,
    systemInfo: null,
    statusBarHeight: 20,
    navBarHeight: 44,
    online: true
  },

  onLaunch() {
    if (wx.cloud) {
      wx.cloud.init({ env: config.CLOUD_ENV, traceUser: true })
    }
    this.readSystemInfo()
    const token = auth.getToken()
    const user = auth.getUser()
    this.globalData.token = token
    this.globalData.userInfo = user || null

    // 静默续期：有 token 时后台校验一次，不阻塞页面首屏。
    if (token) {
      this.refreshSession()
    } else if (wx.getStorageSync('citywalk_auto_login')) {
      // 用户曾主动授权登录，后续启动尝试静默登录；失败则回到品牌登录页。
      auth.silentWechatLogin().then((session) => {
        this.saveSession(session)
        this.notifyAuthChange()
      }).catch(() => {})
    }

    wx.onNetworkStatusChange((res) => {
      this.globalData.online = res.isConnected
    })
    wx.getNetworkType({ success: (res) => { this.globalData.online = res.networkType !== 'none' } })
  },

  readSystemInfo() {
    try {
      const windowInfo = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
      const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null
      const statusBarHeight = windowInfo.statusBarHeight || 20
      const navBarHeight = menu ? (menu.top - statusBarHeight) * 2 + menu.height : 44
      this.globalData.systemInfo = windowInfo
      this.globalData.statusBarHeight = statusBarHeight
      this.globalData.navBarHeight = navBarHeight || 44
    } catch (e) {
      this.globalData.statusBarHeight = 20
      this.globalData.navBarHeight = 44
    }
  },

  async refreshSession() {
    try {
      const me = await get('/auth/me', {}, { silent: true })
      const user = me || auth.getUser()
      if (user) {
        auth.setUser(user)
        this.globalData.userInfo = user
        this.notifyAuthChange()
      }
    } catch (e) {
      // 401 已由 request 统一清理；网络错误保留本地登录态，支持离线浏览。
    }
  },

  saveSession(session) {
    const token = session && (session.token || session.accessToken || session.jwt)
    const user = session && (session.user || session.userInfo || session.profile)
    if (token) {
      auth.setToken(token)
      this.globalData.token = token
    }
    if (user) {
      auth.setUser(user)
      this.globalData.userInfo = user
    }
  },

  notifyAuthChange() {
    const pages = getCurrentPages()
    const current = pages[pages.length - 1]
    if (current && typeof current.onAuthChange === 'function') {
      current.onAuthChange(this.globalData.userInfo)
    }
  },

  setLocation(location) {
    this.globalData.location = location
    wx.setStorageSync(config.STORAGE_KEYS.LOCATION, location)
  },

  getLocation() {
    return this.globalData.location || wx.getStorageSync(config.STORAGE_KEYS.LOCATION) || null
  }
})
