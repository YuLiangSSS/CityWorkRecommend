const { get, post, del } = require('../../utils/request')
const { normalizeCredit, normalizeStats, normalizeUser, pageData, pick } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')

Page({
  data: {
    user: {},
    stats: {},
    credit: {},
    interests: [],
    favoriteCount: 0,
    couponCount: 0,
    unreadCount: 0,
    blockedCount: 0,
    membership: { active: false, planName: '未开通', expireText: '' },
    loading: true,
    offline: false,
    creditPercent: 0,
    creditNext: 120,
    showSettings: false,
    showCreditInfo: false
  },

  onLoad(options) {
    if (!auth.requireLogin('/pages/profile/profile')) return
    const user = auth.getUser() || {}
    this.setData({ user: this.decorateUser(user) })
  },

  onShow() {
    if (auth.isLoggedIn()) this.loadAll()
  },

  onPullDownRefresh() {
    this.loadAll().finally(() => wx.stopPullDownRefresh())
  },

  decorateUser(user) {
    const normalized = normalizeUser(user || {})
    return Object.assign({}, user, normalized, {
      avatar: normalized.avatar || fmt.avatarFallback(),
      nickname: normalized.nickname || '巷友',
      city: normalized.city || '杭州',
      bio: normalized.bio || '在城市里，慢慢走。',
      interestNames: (normalized.interests || []).map((i) => (typeof i === 'string' ? i : i.name)).filter(Boolean)
    })
  },

  async loadAll() {
    if (!this.data.user.id) this.setData({ loading: true })
    let offline = false
    const tasks = [
      get('/auth/me', {}, { silent: true }),
      get('/users/me/stats', {}, { silent: true }),
      get('/users/me/credit', {}, { silent: true }),
      get('/users/me/interests', {}, { silent: true }),
      get('/routes/favorites', { page: 1, size: 1 }, { silent: true }),
      get('/users/me/coupons', { status: 'UNUSED' }, { silent: true }),
      get('/notifications/unread-count', {}, { silent: true }),
      get('/users/me/membership', {}, { silent: true }),
      get('/users/me/blocks', {}, { silent: true })
    ]
    const results = await Promise.all(tasks.map((task) => task.then((data) => ({ ok: true, data })).catch((error) => ({ ok: false, error }))))
    const userData = results[0].ok ? results[0].data : null
    if (results[0].ok && userData) {
      auth.setUser(userData)
      getApp().globalData.userInfo = userData
    }
    let user = this.decorateUser(userData || auth.getUser() || {})
    let stats = results[1].ok ? normalizeStats(results[1].data) : normalizeStats(demo.stats)
    let credit = results[2].ok ? normalizeCredit(results[2].data) : normalizeCredit({ creditScore: 100, level: '良好', frozenScore: 0 })
    let interestsRaw = results[3].ok ? results[3].data : (user.interests || [])
    if (!Array.isArray(interestsRaw)) interestsRaw = interestsRaw && (interestsRaw.interests || interestsRaw.tags || interestsRaw.records) || []
    const interests = (Array.isArray(interestsRaw) ? interestsRaw : []).map((i) => typeof i === 'string' ? i : (i.name || i.label || '')).filter(Boolean)
    let favoriteCount = 0
    if (results[4].ok) {
      const paged = pageData(results[4].data)
      favoriteCount = paged.total || paged.records.length
    } else {
      favoriteCount = 5
      offline = true
    }
    let couponCount = 0
    if (results[5].ok) {
      const paged = pageData(results[5].data)
      couponCount = paged.total || paged.records.length
    } else {
      couponCount = 4
      offline = true
    }
    let unreadCount = 0
    if (results[6].ok) {
      const d = results[6].data
      unreadCount = typeof d === 'number' ? d : Number((d && (d.count || d.unreadCount)) || 0)
    }
    let membership = null
    if (results[7].ok) {
      const m = results[7].data || {}
      const vipLevel = Number(m.vipLevel || 0)
      const active = vipLevel > 0 || !!(m.active || m.isVip || m.vip || (m.status && String(m.status).toUpperCase() === 'ACTIVE'))
      membership = {
        active,
        planName: pick(m, ['planName', 'name', 'levelName'], active ? `巷游会员 Lv.${vipLevel}` : '未开通'),
        expireTime: pick(m, ['expireTime', 'expiresAt', 'endTime', 'expireAt'], ''),
        expireText: pick(m, ['expireTime', 'expiresAt', 'endTime', 'expireAt'], '') ? fmt.formatDate(pick(m, ['expireTime', 'expiresAt', 'endTime', 'expireAt'], '')) : ''
      }
    }
    if (!results[0].ok || !results[1].ok || !results[2].ok) offline = true
    if (!membership) membership = { active: false, planName: '未开通', expireText: '' }
    const blocksData = results[8].ok ? results[8].data : []
    const blockedCount = Array.isArray(blocksData) ? blocksData.length : Number((blocksData && blocksData.total) || 0)
    if (!user.interests || !user.interests.length) user.interests = interests
    user.interestNames = interests
    const percent = Math.max(0, Math.min(100, Math.round((credit.score - 80) / 40 * 100)))
    this.setData({
      user,
      stats,
      credit,
      interests,
      favoriteCount,
      couponCount,
      unreadCount,
      blockedCount,
      membership,
      offline,
      loading: false,
      creditPercent: percent
    })
  },

  editProfile() {
    wx.navigateTo({ url: '/pages/profile/edit' })
  },

  goInterests() {
    wx.navigateTo({ url: '/pages/profile/edit?section=interests' })
  },

  goFavorites() {
    wx.navigateTo({ url: '/pages/routes/list?scene=favorites' })
  },

  goTeams() {
    wx.setStorageSync('citywalk_teams_mine', '1')
    wx.switchTab({ url: '/pages/teams/index' })
  },

  goCoupons() {
    wx.navigateTo({ url: '/pages/coupons/coupons' })
  },

  goFootprints() {
    wx.navigateTo({ url: '/pages/footprints/footprints' })
  },

  goNotifications() {
    wx.navigateTo({ url: '/pages/notifications/notifications' })
  },

  goMembership() {
    wx.navigateTo({ url: '/pages/membership/membership' })
  },

  goVerify() {
    wx.navigateTo({ url: '/pages/profile/edit?section=verify' })
  },

  openCreditInfo() {
    this.setData({ showCreditInfo: true })
  },

  closeCreditInfo() {
    this.setData({ showCreditInfo: false })
  },

  openSettings() {
    this.setData({ showSettings: true })
  },

  async openBlockedList() {
    try {
      const data = await get('/users/me/blocks', {}, { silent: true })
      const list = Array.isArray(data) ? data : (data && data.records) || []
      if (!list.length) {
        wx.showToast({ title: '黑名单是空的', icon: 'none' })
        return
      }
      wx.showActionSheet({
        itemList: list.map((item) => item.nickname || `用户 ${item.id}`),
        success: (res) => {
          const user = list[res.tapIndex]
          if (!user) return
          wx.showModal({
            title: '解除拉黑',
            content: `确定将「${user.nickname}」移出黑名单？`,
            success: async (confirm) => {
              if (!confirm.confirm) return
              try {
                await del(`/users/${user.id}/block`)
                this.setData({ blockedCount: Math.max(0, this.data.blockedCount - 1) })
                wx.showToast({ title: '已解除拉黑', icon: 'none' })
              } catch (e) {}
            }
          })
        }
      })
    } catch (e) {}
  },

  closeSettings() {
    this.setData({ showSettings: false })
  },

  openPrivacy() {
    wx.openSetting({
      success: () => this.setData({ showSettings: false })
    })
  },

  logout() {
    wx.showModal({
      title: '退出登录',
      content: '退出后需要重新登录才能组队、打卡与发布内容。',
      confirmText: '退出',
      confirmColor: '#C65431',
      success: async (res) => {
        if (!res.confirm) return
        await auth.logout(true)
        getApp().globalData.token = ''
        getApp().globalData.userInfo = null
        wx.reLaunch({ url: '/pages/login/login' })
      }
    })
  },

  deleteAccount() {
    wx.showModal({
      title: '注销账号',
      content: '注销后账号将匿名化，发布的动态与组队记录会从个人主页移除。此操作不可撤销，确定继续吗？',
      confirmText: '确认注销',
      confirmColor: '#C65431',
      success: (res) => {
        if (!res.confirm) return
        this.doDeleteAccount()
      }
    })
  },

  async doDeleteAccount() {
    try {
      await post('/users/me/delete', {}, { loading: '正在注销' })
      await auth.logout(false)
      wx.removeStorageSync('citywalk_onboarded')
      wx.reLaunch({ url: '/pages/login/login' })
    } catch (e) {
      if (e.code === 401) return
      wx.showModal({ title: '注销没有完成', content: e.message || '请稍后再试', showCancel: false })
    }
  },

  retry() {
    this.loadAll()
  },

  noop() {}
})
