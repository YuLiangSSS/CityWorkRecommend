const { get, post } = require('../../utils/request')
const { normalizeRoute, normalizePost, pageData } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')
const { STORAGE_KEYS } = require('../../utils/config')

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    user: {},
    greeting: '你好',
    locationReady: false,
    locating: false,
    locationLabel: '开启定位，发现附近路线',
    loading: true,
    offline: false,
    recommendations: [],
    featuredRoute: null,
    recommendRest: [],
    hotRoutes: [],
    posts: [],
    topics: [],
    unreadCount: 0,
    todayLabel: '',
    issueNo: '012',
    nearbyPromo: { visible: false, leaving: false, claimed: false, id: '', title: '', discountText: '', merchantName: '', distanceText: '' }
  },

  onLoad() {
    if (!auth.requireLogin('/pages/index/index')) return
    const app = getApp()
    const user = auth.getUser() || {}
    const cachedLocation = app.getLocation()
    this.setData({
      statusBarHeight: app.globalData.statusBarHeight,
      navBarHeight: app.globalData.navBarHeight,
      user,
      greeting: this.greetingText(),
      todayLabel: this.todayText(),
      locationReady: !!cachedLocation,
      locationLabel: cachedLocation ? '已定位 · 为你推荐附近' : '开启定位，发现附近路线'
    })
    this.loadAll()
    if (!cachedLocation) {
      this.requestLocation(false)
    } else {
      this.checkNearbyPromo(cachedLocation)
    }
  },

  onShow() {
    if (auth.isLoggedIn()) {
      const user = auth.getUser() || {}
      this.setData({ user, greeting: this.greetingText() })
      this.loadUnread()
    }
  },

  onPullDownRefresh() {
    this.loadAll().finally(() => wx.stopPullDownRefresh())
  },

  greetingText() {
    const hour = new Date().getHours()
    if (hour < 6) return '夜深了'
    if (hour < 11) return '早上好'
    if (hour < 14) return '中午好'
    if (hour < 18) return '下午好'
    return '晚上好'
  },

  todayText() {
    const d = new Date()
    const week = ['日', '一', '二', '三', '四', '五', '六']
    return `${d.getMonth() + 1}.${d.getDate()} / 周${week[d.getDay()]}`
  },

  locationParams() {
    const loc = getApp().getLocation()
    if (loc && loc.latitude && loc.longitude) {
      return { lat: loc.latitude, lng: loc.longitude }
    }
    return {}
  },

  async loadAll() {
    if (!this.data.recommendations.length) this.setData({ loading: true })
    const loc = this.locationParams()
    const tasks = [
      get('/routes/recommend', Object.assign({ page: 1, size: 10, limit: 8 }, loc), { silent: true }),
      get('/routes/hot', { limit: 6 }, { silent: true }),
      get('/posts', { page: 1, size: 3 }, { silent: true }),
      get('/topics', {}, { silent: true })
    ]
    const results = await Promise.all(tasks.map((task) => task.then((data) => ({ ok: true, data })).catch((error) => ({ ok: false, error }))))
    let offline = false

    let recommends = []
    if (results[0].ok) {
      recommends = pageData(results[0].data).records.map(normalizeRoute)
    } else {
      offline = true
      recommends = demo.routes.slice(0, 5).map(normalizeRoute)
    }

    let hot = []
    if (results[1].ok) {
      hot = pageData(results[1].data).records.map(normalizeRoute)
    } else {
      offline = true
      hot = demo.routes.slice(0, 5).map(normalizeRoute)
    }

    let posts = []
    if (results[2].ok) {
      posts = pageData(results[2].data).records.map(normalizePost)
    } else {
      offline = true
      posts = demo.posts.slice(0, 3).map(normalizePost)
    }

    let topics = []
    if (results[3].ok) {
      const rawTopics = Array.isArray(results[3].data) ? results[3].data : ((results[3].data && (results[3].data.records || results[3].data.list)) || [])
      topics = rawTopics.map((t, i) => ({
        name: typeof t === 'string' ? t.replace(/#/g, '') : (t.name || t.topic || t.title || ''),
        count: (t && t.count) || (t && t.postCount) || 0,
        color: (t && t.color) || ['#E8DCC7', '#CFDDD3', '#E9C8B2', '#D8D4E2', '#D3E1CD'][i % 5]
      })).filter((t) => t.name)
    } else {
      offline = true
      topics = demo.topics
    }
    if (!topics.length) topics = demo.topics

    this.decorateRoutes(recommends, hot)
    this.setData({
      posts: posts.map(this.decoratePost),
      topics: topics.slice(0, 8),
      offline,
      loading: false
    })
    this.loadUnread()
  },

  decorateRoutes(recommends, hot) {
    const decorated = recommends.map((route) => Object.assign({}, route, {
      tagLine: (route.tags || []).slice(0, 2).join(' · '),
      reasonText: route.reason || '因为你喜欢城市慢行与在地故事',
      isNew: true
    }))
    const hotDecorated = hot.map((route, index) => Object.assign({}, route, {
      rankNo: index + 1,
      rankText: index + 1 < 10 ? `0${index + 1}` : `${index + 1}`,
      hotTop: index < 3,
      heatText: route.hotScore ? `${route.hotScore} 热度` : '本周热门',
      tagLine: (route.tags || []).slice(0, 2).join(' · ')
    }))
    this.setData({
      featuredRoute: decorated[0] || null,
      recommendRest: decorated.slice(1, 5),
      recommendations: decorated,
      hotRoutes: hotDecorated
    })
  },

  decoratePost(post) {
    return Object.assign({}, post, {
      timeText: fmt.formatRelative(post.createdAt),
      firstImage: (post.images && post.images[0]) || '',
      authorName: post.author && post.author.nickname,
      authorId: post.author && post.author.id,
      authorAvatar: (post.author && post.author.avatar) || fmt.avatarFallback(),
      excerpt: post.content && post.content.length > 64 ? `${post.content.slice(0, 64)}…` : post.content
    })
  },

  async loadUnread() {
    if (!auth.isLoggedIn()) return
    try {
      const data = await get('/notifications/unread-count', {}, { silent: true })
      const count = typeof data === 'number' ? data : Number((data && (data.count || data.unreadCount)) || 0)
      this.setData({ unreadCount: count })
    } catch (e) {
      this.setData({ unreadCount: 0 })
    }
  },

  requestLocation(showFeedback) {
    if (this.data.locating) return
    this.setData({ locating: true })
    wx.getLocation({
      type: 'gcj02',
      isHighAccuracy: true,
      highAccuracyExpireTime: 4000,
      success: (res) => {
        const location = {
          latitude: res.latitude,
          longitude: res.longitude,
          accuracy: res.accuracy,
          updatedAt: Date.now()
        }
        getApp().setLocation(location)
        this.setData({
          locating: false,
          locationReady: true,
          locationLabel: '已定位 · 附近 3km 优先'
        })
        if (showFeedback) wx.showToast({ title: '定位成功', icon: 'none' })
        this.loadAll()
        this.checkNearbyPromo(location)
      },
      fail: (err) => {
        this.setData({ locating: false, locationReady: false, locationLabel: '定位未开启 · 点击授权' })
        if (showFeedback) {
          wx.showModal({
            title: '需要位置权限',
            content: '开启定位后，我们会优先推荐你附近的路线，并在打卡时校验 50 米围栏。',
            confirmText: '去设置',
            cancelText: '暂不',
            success: (res) => {
              if (res.confirm) {
                wx.openSetting({
                  success: (setting) => {
                    if (setting.authSetting['scope.userLocation']) this.requestLocation(true)
                  }
                })
              }
            }
          })
        }
      }
    })
  },

  onTapLocation() {
    this.requestLocation(true)
  },

  goSearch() {
    wx.navigateTo({ url: '/pages/routes/list?focus=1' })
  },

  goRoutes() {
    wx.navigateTo({ url: '/pages/routes/list' })
  },

  goRoute(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/routes/detail?id=${id}` })
  },

  goPost(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/community/detail?id=${id}` })
  },

  goUser(e) {
    const id = e.currentTarget.dataset.userId
    if (id) wx.navigateTo({ url: `/pages/user/profile?id=${id}` })
  },

  goCommunity() {
    wx.switchTab({ url: '/pages/community/index' })
  },

  goTeams() {
    wx.switchTab({ url: '/pages/teams/index' })
  },

  openTopic(e) {
    const tag = e.currentTarget.dataset.tag
    wx.navigateTo({ url: `/pages/routes/list?tag=${encodeURIComponent(tag)}` })
  },

  openNotifications() {
    wx.navigateTo({ url: '/pages/notifications/notifications' })
  },

  retry() {
    this.loadAll()
  },

  async checkNearbyPromo(location) {
    if (!location || !location.latitude || !location.longitude) return
    try {
      const data = await get('/coupons/nearby', { lat: location.latitude, lng: location.longitude }, { silent: true })
      const list = Array.isArray(data) ? data : ((data && (data.records || data.list)) || [])
      const hit = list.find((item) => item && !item.claimed && item.merchant &&
        String(item.merchant.name || '').indexOf('瑞幸') > -1 &&
        Number(item.distanceKm === null || item.distanceKm === undefined ? 99 : item.distanceKm) <= (Number(item.claimRadiusM || 1000) / 1000))
      if (!hit) return
      const seenKey = 'citywalk_nearby_promo_' + hit.id
      const seen = Number(wx.getStorageSync(seenKey) || 0)
      if (seen && Date.now() - seen < 6 * 60 * 60 * 1000) return
      wx.setStorageSync(seenKey, Date.now())
      const distanceM = Math.max(1, Math.round(Number(hit.distanceKm || 0) * 1000))
      this.setData({
        nearbyPromo: {
          visible: true,
          leaving: false,
          claimed: false,
          id: hit.id,
          title: hit.title || '附近好券',
          discountText: hit.discountDesc || '',
          merchantName: (hit.merchant && hit.merchant.name) || '附近商家',
          distanceText: distanceM < 1000 ? distanceM + ' 米' : (distanceM / 1000).toFixed(1) + ' 公里'
        }
      })
      clearTimeout(this.nearbyPromoTimer)
      this.nearbyPromoTimer = setTimeout(() => this.dismissNearbyPromo(), 8000)
    } catch (e) {}
  },

  dismissNearbyPromo() {
    if (!this.data.nearbyPromo.visible) return
    this.setData({ 'nearbyPromo.leaving': true })
    setTimeout(() => this.setData({ 'nearbyPromo.visible': false, 'nearbyPromo.leaving': false }), 420)
  },

  closeNearbyPromo() {
    clearTimeout(this.nearbyPromoTimer)
    this.dismissNearbyPromo()
  },

  async claimNearbyCoupon() {
    const promo = this.data.nearbyPromo
    if (!promo.visible) return
    if (promo.claimed) {
      this.goCouponsFromPromo()
      return
    }
    try {
      await post('/coupons/' + promo.id + '/claim', {}, { loading: '正在领券' })
      clearTimeout(this.nearbyPromoTimer)
      this.setData({ 'nearbyPromo.claimed': true })
      wx.showToast({ title: '已领取，已放入我的券包', icon: 'none' })
      this.nearbyPromoTimer = setTimeout(() => this.dismissNearbyPromo(), 5000)
    } catch (e) {}
  },

  goCouponsFromPromo() {
    clearTimeout(this.nearbyPromoTimer)
    this.setData({ 'nearbyPromo.visible': false, 'nearbyPromo.leaving': false })
    wx.navigateTo({ url: '/pages/coupons/coupons' })
  },

  onShareAppMessage() {
    return {
      title: '巷游 CityWalk · 把城市走成一本杂志',
      path: '/pages/index/index',
      imageUrl: '/assets/images/hero-home.jpg'
    }
  }
})
