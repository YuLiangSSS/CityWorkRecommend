const { STORAGE_KEYS } = require('./config')
const http = require('./request')
const fmt = require('./format')

function getToken() {
  return wx.getStorageSync(STORAGE_KEYS.TOKEN) || ''
}

function setToken(token) {
  if (token) wx.setStorageSync(STORAGE_KEYS.TOKEN, token)
}

function getUser() {
  return wx.getStorageSync(STORAGE_KEYS.USER) || null
}

function setUser(user) {
  if (user) {
    const normalized = Object.assign({}, user, {
      avatar: fmt.resolveImage(user.avatar, '', fmt.avatarFallback())
    })
    wx.setStorageSync(STORAGE_KEYS.USER, normalized)
  }
}

function clearAuth() {
  wx.removeStorageSync(STORAGE_KEYS.TOKEN)
  wx.removeStorageSync(STORAGE_KEYS.USER)
}

function isLoggedIn() {
  return !!getToken()
}

function getUserId() {
  const user = getUser() || {}
  return user.id || user.userId || null
}

function wxLogin() {
  return new Promise((resolve, reject) => {
    wx.login({
      success(res) {
        if (res.code) resolve(res.code)
        else reject(new Error('微信登录凭证获取失败'))
      },
      fail(err) {
        reject(new Error((err && err.errMsg) || '微信登录失败'))
      }
    })
  })
}

function sessionFrom(payload) {
  const data = payload || {}
  const token = data.token || data.accessToken || data.jwt || data.access_token
  const user = data.user || data.userInfo || data.profile || data.userProfile || null
  return { token, user, raw: data }
}

function persistSession(session) {
  if (session && session.token) setToken(session.token)
  if (session && session.user) setUser(session.user)
  if (session && session.token) wx.setStorageSync(STORAGE_KEYS.AUTO_LOGIN, true)
  return session
}

async function wechatLogin(profile) {
  const code = await wxLogin()
  const data = await http.post('/auth/wechat-login', {
    code,
    nickname: (profile && profile.nickname) || '',
    avatar: (profile && profile.avatar) || ''
  }, { auth: false, loading: '正在登录' })
  return persistSession(sessionFrom(data))
}

async function silentWechatLogin() {
  const code = await wxLogin()
  const cached = getUser() || {}
  const data = await http.post('/auth/wechat-login', {
    code,
    nickname: cached.nickname || '',
    avatar: cached.avatar || ''
  }, { auth: false, silent: true })
  return persistSession(sessionFrom(data))
}

async function devLogin(role, nickname) {
  const data = await http.post('/auth/dev-login', {
    role: role || 'USER',
    nickname: nickname || ''
  }, { auth: false, loading: '正在进入' })
  return persistSession(sessionFrom(data))
}

async function logout(callRemote) {
  if (callRemote !== false && getToken()) {
    try {
      await http.post('/auth/logout', {}, { silent: true })
    } catch (e) {
      // 离线时仍清理本地登录态
    }
  }
  clearAuth()
  try { wx.removeStorageSync(STORAGE_KEYS.AUTO_LOGIN) } catch (e) {}
}

function requireLogin(redirect) {
  if (isLoggedIn()) return true
  const target = redirect || '/pages/index/index'
  wx.reLaunch({ url: `/pages/login/login?redirect=${encodeURIComponent(target)}` })
  return false
}

module.exports = {
  getToken,
  setToken,
  getUser,
  setUser,
  clearAuth,
  isLoggedIn,
  getUserId,
  wxLogin,
  wechatLogin,
  silentWechatLogin,
  devLogin,
  logout,
  requireLogin,
  persistSession,
  sessionFrom
}
