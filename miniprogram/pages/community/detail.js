const { get, post, del } = require('../../utils/request')
const { normalizePost, normalizeComment, pageData } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')

const REPORT_REASONS = ['色情低俗', '辱骂攻击', '虚假信息', '广告营销', '侵犯隐私', '其他']

Page({
  data: {
    id: '',
    post: null,
    comments: [],
    commentsPage: 1,
    commentsHasMore: true,
    commentsLoading: false,
    loading: true,
    errorMessage: '',
    offline: false,
    commentInput: '',
    commentCount: 0,
    currentUser: {},
    showRepost: false,
    repostComment: '',
    showReport: false,
    reportTargetType: 'POST',
    blockedAuthor: false,
    reportReasons: REPORT_REASONS,
    reportReason: '',
    reportDetail: '',
    actionBusy: false,
    commentFocus: false
  },

  onLoad(options) {
    if (!auth.requireLogin('/pages/community/detail')) return
    const id = options && options.id ? options.id : ''
    if (!id) {
      this.setData({ loading: false, errorMessage: '缺少动态编号' })
      return
    }
    this.setData({ id, currentUser: auth.getUser() || {} })
    this.loadPost()
    this.loadComments(true)
  },

  onReachBottom() {
    if (this.data.commentsHasMore && !this.data.commentsLoading && !this.data.loading) this.loadComments(false)
  },

  onPullDownRefresh() {
    Promise.all([this.loadPost(), this.loadComments(true)]).finally(() => wx.stopPullDownRefresh())
  },

  async loadPost() {
    try {
      const data = await get(`/posts/${this.data.id}`, {}, { silent: true })
      this.applyPost(normalizePost(data), false)
    } catch (e) {
      if (e.code === 401) return
      const raw = demo.posts.find((p) => String(p.id) === String(this.data.id)) || demo.posts[0]
      this.applyPost(normalizePost(raw), true)
    }
  },

  applyPost(post, offline) {
    const decorated = Object.assign({}, post, {
      timeText: fmt.formatRelative(post.createdAt),
      authorName: post.author.nickname,
      authorAvatar: post.author.avatar || fmt.avatarFallback(),
      authorBio: post.author.bio || post.author.city,
      likeText: fmt.formatCount(post.likeCount),
      commentText: fmt.formatCount(post.commentCount),
      repostText: fmt.formatCount(post.repostCount),
      dropcap: post.content ? post.content.slice(0, 1) : '巷',
      contentRest: post.content ? post.content.slice(1) : ''
    })
    this.setData({
      post: decorated,
      commentCount: post.commentCount,
      loading: false,
      offline,
      errorMessage: offline ? '本地服务未连接，当前展示动态样张' : ''
    })
    this.loadBlockState()
  },

  async loadBlockState(authorId) {
    const id = authorId || (this.data.post && this.data.post.author && this.data.post.author.id)
    if (!id || !auth.isLoggedIn()) return
    try {
      const data = await get(`/users/${id}/block-status`, {}, { silent: true })
      this.setData({ blockedAuthor: !!(data && data.blocked) })
    } catch (e) {}
  },

  async loadComments(reset) {
    if (this.data.commentsLoading) return
    if (!reset && !this.data.commentsHasMore) return
    const page = reset ? 1 : this.data.commentsPage + 1
    this.setData({ commentsLoading: true })
    try {
      const data = await get(`/posts/${this.data.id}/comments`, { page, size: 15 }, { silent: true })
      const paged = pageData(data)
      const comments = paged.records.map(normalizeComment).map((c) => Object.assign({}, c, {
        timeText: fmt.formatRelative(c.createdAt),
        authorName: c.user.nickname,
        authorAvatar: c.user.avatar || fmt.avatarFallback(),
        parentLabel: c.replyTo ? `回复 ${c.replyTo}` : ''
      }))
      this.setData({
        comments: reset ? comments : this.data.comments.concat(comments),
        commentsPage: page,
        commentsHasMore: paged.hasMore,
        commentsLoading: false
      })
    } catch (e) {
      if (e.code === 401) return
      if (reset) {
        const comments = demo.comments.map(normalizeComment).map((c) => Object.assign({}, c, {
          timeText: fmt.formatRelative(c.createdAt),
          authorName: c.user.nickname,
          authorAvatar: c.user.avatar || fmt.avatarFallback(),
          parentLabel: ''
        }))
        this.setData({ comments, commentsHasMore: false, commentsLoading: false })
      } else {
        this.setData({ commentsLoading: false, commentsHasMore: false })
      }
    }
  },

  onCommentInput(e) {
    this.setData({ commentInput: e.detail.value })
  },

  async sendComment() {
    const content = this.data.commentInput.trim()
    if (!content || this.data.actionBusy) return
    this.setData({ actionBusy: true })
    try {
      const data = await post(`/posts/${this.data.id}/comments`, { content }, { loading: '发送评论' })
      const status = data && data.status
      if (status && String(status).toUpperCase() === 'PENDING') {
        this.setData({ commentInput: '', commentFocus: false })
        wx.showToast({ title: '评论已转人工审核', icon: 'none', duration: 2400 })
        return
      }
      const item = data && (data.id || data.commentId) ? normalizeComment(data) : null
      const current = this.data.currentUser
      const added = item ? Object.assign({}, item, {
        timeText: '刚刚',
        authorName: (item.user && item.user.nickname) || current.nickname || '我',
        authorAvatar: (item.user && item.user.avatar) || current.avatar || fmt.avatarFallback(),
        parentLabel: ''
      }) : {
        id: `local-${Date.now()}`,
        content,
        timeText: '刚刚',
        authorName: current.nickname || '我',
        authorAvatar: current.avatar || fmt.avatarFallback(),
        parentLabel: ''
      }
      this.setData({
        comments: this.data.comments.concat(added),
        commentInput: '',
        commentCount: this.data.commentCount + 1,
        commentFocus: false
      })
      wx.showToast({ title: '评论已发送', icon: 'none' })
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ actionBusy: false })
    }
  },

  toggleLike() {
    if (this.data.actionBusy || !this.data.post) return
    const previous = this.data.post
    const next = !previous.liked
    const count = previous.likeCount + (next ? 1 : -1)
    this.setData({
      'post.liked': next,
      'post.likeCount': count,
      'post.likeText': fmt.formatCount(count),
      actionBusy: true
    })
    post(`/posts/${this.data.id}/like`, {}, { silent: true }).then((data) => {
      if (data && (data.liked !== undefined || data.likeCount !== undefined)) {
        this.setData({
          'post.liked': data.liked !== undefined ? !!data.liked : next,
          'post.likeCount': data.likeCount !== undefined ? data.likeCount : count,
          'post.likeText': fmt.formatCount(data.likeCount !== undefined ? data.likeCount : count)
        })
      }
    }).catch((err) => {
      if (err.code === 'NETWORK_ERROR') {
        wx.showToast({ title: '本地样张已点赞（未同步）', icon: 'none' })
      } else if (err.code !== 401) {
        this.setData({
          'post.liked': previous.liked,
          'post.likeCount': previous.likeCount,
          'post.likeText': previous.likeText
        })
        wx.showToast({ title: '点赞失败', icon: 'none' })
      }
    }).finally(() => this.setData({ actionBusy: false }))
  },

  focusComment() {
    this.setData({ commentFocus: true })
  },

  previewImage(e) {
    const index = Number(e.currentTarget.dataset.index)
    const urls = this.data.post.images
    if (urls && urls.length) wx.previewImage({ current: urls[index], urls })
  },

  openRoute() {
    const routeId = this.data.post && this.data.post.routeId
    if (routeId) wx.navigateTo({ url: `/pages/routes/detail?id=${routeId}` })
  },

  goUser(e) {
    const userId = e.currentTarget.dataset.userId || (e.currentTarget.dataset.userid)
    if (userId) wx.navigateTo({ url: `/pages/user/profile?id=${userId}` })
  },

  openRepost() {
    this.setData({ showRepost: true, repostComment: '' })
  },

  closeRepost() {
    this.setData({ showRepost: false })
  },

  onRepostInput(e) {
    this.setData({ repostComment: e.detail.value })
  },

  async submitRepost() {
    if (this.data.actionBusy) return
    this.setData({ actionBusy: true })
    try {
      await post(`/posts/${this.data.id}/repost`, { comment: this.data.repostComment.trim() }, { loading: '转发中' })
      this.setData({
        showRepost: false,
        'post.repostCount': this.data.post.repostCount + 1,
        'post.repostText': fmt.formatCount(this.data.post.repostCount + 1)
      })
      wx.showToast({ title: '已转发到我的动态', icon: 'none' })
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ actionBusy: false })
    }
  },

  openReport() {
    this.setData({ showReport: true, reportTargetType: 'POST', reportReason: '', reportDetail: '' })
  },

  openUserReport() {
    if (!this.data.post || !this.data.post.author) return
    this.setData({ showReport: true, reportTargetType: 'USER', reportReason: '', reportDetail: '' })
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
        targetType: this.data.reportTargetType || 'POST',
        targetId: this.data.reportTargetType === 'USER' ? this.data.post.author.id : this.data.id,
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

  async toggleBlockAuthor() {
    const authorId = this.data.post && this.data.post.author && this.data.post.author.id
    if (!authorId || this.data.actionBusy) return
    if (this.data.blockedAuthor) {
      this.setData({ actionBusy: true })
      try {
        await del(`/users/${authorId}/block`)
        this.setData({ blockedAuthor: false })
        wx.showToast({ title: '已取消拉黑该作者', icon: 'none' })
      } catch (e) {
        if (e.code === 401) return
      } finally {
        this.setData({ actionBusy: false })
      }
      return
    }
    const confirmed = await new Promise((resolve) => {
      wx.showModal({
        title: '拉黑作者',
        content: '拉黑后，你将不再看到该作者的动态和评论，也无法与其互动。',
        confirmText: '确认拉黑',
        success: (res) => resolve(!!res.confirm),
        fail: () => resolve(false)
      })
    })
    if (!confirmed) return
    this.setData({ actionBusy: true })
    try {
      await post(`/users/${authorId}/block`, {})
      this.setData({ blockedAuthor: true })
      wx.showToast({ title: '已拉黑该作者', icon: 'none' })
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ actionBusy: false })
    }
  },

  retry() {
    this.loadPost()
    this.loadComments(true)
  },

  noop() {},

  onShareAppMessage() {
    const post = this.data.post
    return {
      title: post ? post.content.slice(0, 24) : '巷游社区',
      path: `/pages/community/detail?id=${this.data.id}`,
      imageUrl: post && post.images && post.images.length ? post.images[0] : '/assets/images/hero-home.jpg'
    }
  }
})
