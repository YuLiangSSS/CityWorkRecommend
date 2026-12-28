const { get, post } = require('../../utils/request')
const { normalizePost, pageData } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')

Page({
  data: {
    topics: [],
    activeTopic: '',
    activeTopicName: '全部动态',
    posts: [],
    page: 1,
    size: 10,
    total: 0,
    hasMore: true,
    loading: true,
    loadingMore: false,
    offline: false,
    likeBusy: {}
  },

  onLoad() {
    if (!auth.requireLogin('/pages/community/index')) return
    this.loadTopics()
    this.loadPosts(true)
  },

  onShow() {
    if (auth.isLoggedIn() && this.data.posts.length && !this.data.loading) {
      this.loadPosts(true, true)
    }
  },

  onPullDownRefresh() {
    Promise.all([this.loadTopics(), this.loadPosts(true)]).finally(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loadingMore && !this.data.loading) this.loadPosts(false)
  },

  async loadTopics() {
    try {
      const data = await get('/topics', {}, { silent: true })
      const raw = Array.isArray(data) ? data : ((data && (data.records || data.list || data.topics)) || [])
      const topics = raw.map((t, index) => ({
        name: typeof t === 'string' ? t.replace(/#/g, '') : (t.name || t.topic || t.title || '').replace(/#/g, ''),
        count: (t && (t.count || t.postCount)) || 0,
        color: (t && t.color) || ['#E8DCC7', '#CFDDD3', '#E9C8B2', '#D8D4E2', '#D3E1CD'][index % 5]
      })).filter((t) => t.name)
      const merged = [{ name: '', count: 0, color: '', label: '全部' }].concat(topics.map((t) => Object.assign({}, t, { label: t.name })))
      this.setData({ topics: merged.length > 1 ? merged : [{ name: '', count: 0, color: '', label: '全部' }].concat(demo.topics.map((t) => Object.assign({}, t, { label: t.name }))) })
    } catch (e) {
      this.setData({ topics: [{ name: '', count: 0, color: '', label: '全部' }].concat(demo.topics.map((t) => Object.assign({}, t, { label: t.name }))) })
    }
  },

  selectTopic(e) {
    const topic = e.currentTarget.dataset.topic
    const item = this.data.topics.find((t) => t.name === topic)
    if (topic === this.data.activeTopic) return
    this.setData({ activeTopic: topic, activeTopicName: item ? item.label : '全部动态', posts: [] })
    this.loadPosts(true)
  },

  async loadPosts(reset, silent) {
    if (reset) {
      if (!silent) this.setData({ loading: true })
    } else {
      this.setData({ loadingMore: true })
    }
    const page = reset ? 1 : this.data.page + 1
    const params = { page, size: this.data.size }
    if (this.data.activeTopic) params.topic = this.data.activeTopic
    try {
      const data = await get('/posts', params, { silent: true })
      const paged = pageData(data)
      const list = paged.records.map(normalizePost).map(this.decoratePost)
      this.setData({
        posts: reset ? list : this.data.posts.concat(list),
        page,
        total: paged.total,
        hasMore: paged.hasMore,
        loading: false,
        loadingMore: false,
        offline: false
      })
    } catch (e) {
      if (e.code === 401) return
      let list = demo.posts
      if (this.data.activeTopic) list = list.filter((p) => p.topic === this.data.activeTopic)
      const decorated = list.map(normalizePost).map(this.decoratePost)
      this.setData({
        posts: reset ? decorated : this.data.posts,
        total: decorated.length,
        hasMore: false,
        loading: false,
        loadingMore: false,
        offline: true
      })
    }
  },

  decoratePost(post) {
    return Object.assign({}, post, {
      timeText: fmt.formatRelative(post.createdAt),
      authorName: post.author.nickname,
      authorId: post.author.id,
      authorAvatar: post.author.avatar || fmt.avatarFallback(),
      authorCity: post.author.city,
      images: (post.images || []).slice(0, 3),
      imageCount: (post.images || []).length,
      likeText: fmt.formatCount(post.likeCount),
      commentText: fmt.formatCount(post.commentCount),
      repostText: fmt.formatCount(post.repostCount)
    })
  },

  openDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/community/detail?id=${id}` })
  },

  goUser(e) {
    const id = e.currentTarget.dataset.userId
    if (id) wx.navigateTo({ url: `/pages/user/profile?id=${id}` })
  },

  previewImages(e) {
    const index = Number(e.currentTarget.dataset.index)
    const post = this.data.posts[index]
    if (!post || !post.images.length) return
    const current = e.currentTarget.dataset.url || post.images[0]
    wx.previewImage({ current, urls: post.images })
  },

  toggleLike(e) {
    const id = e.currentTarget.dataset.id
    const index = Number(e.currentTarget.dataset.index)
    if (this.data.likeBusy[id]) return
    const posts = this.data.posts.slice()
    const previous = Object.assign({}, posts[index])
    posts[index] = Object.assign({}, posts[index], {
      liked: !posts[index].liked,
      likeCount: posts[index].likeCount + (posts[index].liked ? -1 : 1),
      likeText: fmt.formatCount(posts[index].likeCount + (posts[index].liked ? -1 : 1))
    })
    this.setData({ posts, [`likeBusy.${id}`]: true })
    post(`/posts/${id}/like`, {}, { silent: true }).then((data) => {
      const result = data || {}
      const target = this.data.posts.find((p) => String(p.id) === String(id))
      if (target && (result.liked !== undefined || result.likeCount !== undefined)) {
        const updated = this.data.posts.map((p) => String(p.id) === String(id) ? Object.assign({}, p, {
          liked: result.liked !== undefined ? !!result.liked : p.liked,
          likeCount: result.likeCount !== undefined ? result.likeCount : p.likeCount,
          likeText: fmt.formatCount(result.likeCount !== undefined ? result.likeCount : p.likeCount)
        }) : p)
        this.setData({ posts: updated })
      }
    }).catch((err) => {
      if (err.code !== 401) {
        if (err.code === 'NETWORK_ERROR') {
          wx.showToast({ title: '本地样张已点赞（未同步）', icon: 'none' })
        } else {
          const rollback = this.data.posts.map((p) => String(p.id) === String(id) ? previous : p)
          this.setData({ posts: rollback })
          wx.showToast({ title: '点赞失败', icon: 'none' })
        }
      }
    }).finally(() => {
      const busy = Object.assign({}, this.data.likeBusy)
      delete busy[id]
      this.setData({ likeBusy: busy })
    })
  },

  goPublish() {
    wx.navigateTo({ url: '/pages/community/post' })
  },

  retry() {
    this.loadPosts(true)
  }
})
