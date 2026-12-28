const { get, post, del } = require('../../utils/request')
const { normalizePost, pageData } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const auth = require('../../utils/auth')

const REPORT_REASONS = ['色情低俗', '辱骂攻击', '虚假信息', '广告营销', '侵犯隐私', '其他']

Page({
  data: {
    userId: '',
    user: null,
    stats: {},
    interests: [],
    posts: [],
    loading: true,
    errorMessage: '',
    isSelf: false,
    blocked: false,
    creditPercent: 0,
    actionBusy: false,
    showReport: false,
    reportReasons: REPORT_REASONS,
    reportReason: '',
    reportDetail: ''
  },

  onLoad(options) {
    if (!auth.requireLogin('/pages/user/profile')) return
    const id = options && options.id ? options.id : ''
    if (!id) {
      this.setData({ loading: false, errorMessage: '缺少用户编号' })
      return
    }
    this.setData({ userId: id })
    this.loadProfile()
  },

  onPullDownRefresh() {
    this.loadProfile().finally(() => wx.stopPullDownRefresh())
  },

  async loadProfile() {
    this.setData({ loading: true, errorMessage: '' })
    try {
      const data = await get(`/users/${this.data.userId}/profile`, {}, { silent: true })
      this.applyProfile(data)
    } catch (e) {
      if (e.code === 401) return
      this.setData({ loading: false, user: null, errorMessage: e.message || '这位漫步者的主页暂时找不到' })
    }
  },

  applyProfile(data) {
    const raw = data || {}
    const user = Object.assign({}, raw, {
      avatar: fmt.resolveImage(raw.avatar, '', fmt.avatarFallback()),
      isVip: Number(raw.vipLevel || 0) > 0,
      isRealName: !!raw.verified
    })
    const interests = Array.isArray(raw.interests) ? raw.interests : []
    const score = Number(raw.creditScore || 100)
    const creditPercent = Math.max(0, Math.min(100, Math.round((score - 80) / 40 * 100)))
    this.setData({
      user,
      stats: raw.stats || {},
      interests,
      isSelf: !!raw.isSelf || String(auth.getUserId()) === String(this.data.userId),
      blocked: !!raw.blocked,
      creditPercent,
      loading: false,
      errorMessage: ''
    })
    wx.setNavigationBarTitle({ title: `${raw.nickname || '漫步者'}的主页` })
    this.loadPosts()
  },

  async loadPosts() {
    try {
      const data = await get('/posts', { userId: this.data.userId, page: 1, size: 20 }, { silent: true })
      const paged = pageData(data)
      const posts = paged.records.map(normalizePost).map((post) => Object.assign({}, post, {
        timeText: fmt.formatRelative(post.createdAt),
        likeText: fmt.formatCount(post.likeCount),
        commentText: fmt.formatCount(post.commentCount),
        previewImages: (post.images || []).slice(0, 3)
      }))
      this.setData({ posts })
    } catch (e) {
      this.setData({ posts: [] })
    }
  },

  goPost(e) {
    const id = e.currentTarget.dataset.id
    if (id) wx.navigateTo({ url: `/pages/community/detail?id=${id}` })
  },

  goMyProfile() {
    wx.switchTab({ url: '/pages/profile/profile' })
  },

  async toggleBlock() {
    if (this.data.actionBusy) return
    if (this.data.blocked) {
      this.setData({ actionBusy: true })
      try {
        await del(`/users/${this.data.userId}/block`)
        this.setData({ blocked: false })
        wx.showToast({ title: '已取消拉黑', icon: 'none' })
      } catch (e) {
        if (e.code === 401) return
      } finally {
        this.setData({ actionBusy: false })
      }
      return
    }
    const confirmed = await new Promise((resolve) => {
      wx.showModal({
        title: '拉黑该用户',
        content: '拉黑后，你将不再看到对方的动态和评论，也无法与其互动。',
        confirmText: '确认拉黑',
        success: (res) => resolve(!!res.confirm),
        fail: () => resolve(false)
      })
    })
    if (!confirmed) return
    this.setData({ actionBusy: true })
    try {
      await post(`/users/${this.data.userId}/block`, {})
      this.setData({ blocked: true })
      wx.showToast({ title: '已拉黑该用户', icon: 'none' })
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ actionBusy: false })
    }
  },

  openReport() {
    this.setData({ showReport: true, reportReason: '', reportDetail: '' })
  },

  closeReport() {
    this.setData({ showReport: false })
  },

  selectReportReason(e) {
    this.setData({ reportReason: e.currentTarget.dataset.reason })
  },

  onReportDetail(e) {
    this.setData({ reportDetail: e.detail.value })
  },

  async submitReport() {
    if (!this.data.reportReason) {
      wx.showToast({ title: '请选择举报原因', icon: 'none' })
      return
    }
    if (this.data.actionBusy) return
    this.setData({ actionBusy: true })
    try {
      await post('/reports', {
        targetType: 'USER',
        targetId: this.data.userId,
        reason: this.data.reportReason,
        detail: this.data.reportDetail.trim()
      }, { loading: '提交举报' })
      this.setData({ showReport: false })
      wx.showToast({ title: '举报已提交，平台将先进行自动审核', icon: 'none' })
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ actionBusy: false })
    }
  },

  retry() {
    this.loadProfile()
  },

  noop() {},

  onShareAppMessage() {
    return {
      title: this.data.user ? `${this.data.user.nickname}的巷游主页` : '巷游漫步者主页',
      path: `/pages/user/profile?id=${this.data.userId}`
    }
  }
})
