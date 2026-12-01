const { get, put } = require('../../utils/request')
const { normalizeNotification, pageData } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')

const TYPE_META = {
  TEAM: { icon: '队', color: '#E1EBDD', tone: 'team' },
  COUPON: { icon: '券', color: '#F7E6D6', tone: 'coupon' },
  CHECKIN: { icon: '迹', color: '#E9E2D1', tone: 'checkin' },
  COMMUNITY: { icon: '巷', color: '#E5E0EC', tone: 'community' },
  SYSTEM: { icon: '信', color: '#E8E4D9', tone: 'system' }
}

Page({
  data: {
    tab: 'ALL',
    tabs: [
      { label: '全部', value: 'ALL' },
      { label: '未读', value: 'UNREAD' }
    ],
    notifications: [],
    filtered: [],
    unreadCount: 0,
    loading: true,
    offline: false,
    page: 1,
    size: 20,
    hasMore: true,
    loadingMore: false
  },

  onLoad() {
    if (!auth.requireLogin('/pages/notifications/notifications')) return
    this.loadNotifications(true)
  },

  onShow() {
    if (auth.isLoggedIn() && !this.data.loading) this.loadNotifications(true, true)
  },

  onPullDownRefresh() {
    this.loadNotifications(true).finally(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loadingMore) this.loadNotifications(false)
  },

  selectTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ tab })
    this.applyFilter(this.data.notifications, tab)
  },

  async loadNotifications(reset, silent) {
    if (!silent) this.setData({ loading: reset })
    const page = reset ? 1 : this.data.page + 1
    try {
      const data = await get('/notifications', { page, size: this.data.size }, { silent: true })
      const paged = pageData(data)
      const list = paged.records.map(normalizeNotification).map(this.decorate)
      const notifications = reset ? list : this.data.notifications.concat(list)
      this.setData({
        notifications,
        page,
        hasMore: paged.hasMore,
        unreadCount: notifications.filter((n) => !n.read).length,
        loading: false,
        loadingMore: false,
        offline: false
      })
      this.applyFilter(notifications, this.data.tab)
    } catch (e) {
      if (e.code === 401) return
      const list = demo.notifications.map(normalizeNotification).map(this.decorate)
      this.setData({
        notifications: list,
        unreadCount: list.filter((n) => !n.read).length,
        loading: false,
        loadingMore: false,
        offline: true,
        hasMore: false
      })
      this.applyFilter(list, this.data.tab)
    }
  },

  decorate(item) {
    const meta = TYPE_META[String(item.type || 'SYSTEM').toUpperCase()] || TYPE_META.SYSTEM
    return Object.assign({}, item, {
      timeText: fmt.formatRelative(item.createdAt),
      icon: meta.icon,
      iconBg: meta.color,
      tone: meta.tone,
      targetType: (item.raw && item.raw.targetType) || '',
      targetId: (item.raw && item.raw.targetId) || (item.raw && item.raw.bizId) || ''
    })
  },

  applyFilter(list, tab) {
    const filtered = tab === 'UNREAD' ? list.filter((n) => !n.read) : list.slice()
    this.setData({ filtered })
  },

  async markAllRead() {
    if (!this.data.unreadCount) {
      wx.showToast({ title: '没有未读消息', icon: 'none' })
      return
    }
    const previous = this.data.notifications.map((n) => Object.assign({}, n))
    const notifications = this.data.notifications.map((n) => Object.assign({}, n, { read: true }))
    this.setData({ notifications, unreadCount: 0 })
    this.applyFilter(notifications, this.data.tab)
    try {
      await put('/notifications/read-all', {}, { loading: '正在标记' })
      wx.showToast({ title: '已全部标记为已读', icon: 'none' })
    } catch (e) {
      if (e.code === 'NETWORK_ERROR') {
        wx.showToast({ title: '本地样张已标记（未同步）', icon: 'none' })
      } else if (e.code !== 401) {
        this.setData({ notifications: previous, unreadCount: previous.filter((n) => !n.read).length })
        this.applyFilter(previous, this.data.tab)
      }
    }
  },

  async openItem(e) {
    const id = e.currentTarget.dataset.id
    const index = this.data.notifications.findIndex((n) => String(n.id) === String(id))
    if (index < 0) return
    const item = this.data.notifications[index]
    if (!item.read) {
      const notifications = this.data.notifications.slice()
      notifications[index] = Object.assign({}, notifications[index], { read: true })
      this.setData({
        notifications,
        unreadCount: Math.max(0, this.data.unreadCount - 1)
      })
      this.applyFilter(notifications, this.data.tab)
      put(`/notifications/${id}/read`, {}, { silent: true }).catch(() => {})
    }
    if (item.targetType && item.targetId) {
      const type = String(item.targetType).toUpperCase()
      if (type === 'TEAM') wx.navigateTo({ url: `/pages/teams/detail?id=${item.targetId}` })
      else if (type === 'POST' || type === 'COMMUNITY') wx.navigateTo({ url: `/pages/community/detail?id=${item.targetId}` })
      else if (type === 'ROUTE') wx.navigateTo({ url: `/pages/routes/detail?id=${item.targetId}` })
      else if (type === 'COUPON') wx.navigateTo({ url: '/pages/coupons/coupons' })
      else if (type === 'CHECKIN') wx.navigateTo({ url: '/pages/footprints/footprints' })
    }
  },

  retry() {
    this.loadNotifications(true)
  }
})
