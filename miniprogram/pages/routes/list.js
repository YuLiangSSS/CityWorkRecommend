const { get } = require('../../utils/request')
const { normalizeRoute, pageData } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')
const { INTEREST_FALLBACK } = require('../../utils/config')

const DISTANCE_OPTIONS = [
  { label: '不限距离', value: '' },
  { label: '1km 内', value: 1 },
  { label: '3km 内', value: 3 },
  { label: '5km 内', value: 5 }
]
const DURATION_OPTIONS = [
  { label: '不限时长', value: '' },
  { label: '2 小时内', value: 'short' },
  { label: '2–3 小时', value: 'medium' },
  { label: '3 小时以上', value: 'long' }
]
const DIFFICULTY_OPTIONS = [
  { label: '不限难度', value: '' },
  { label: '轻松', value: '轻松' },
  { label: '适中', value: '中等' },
  { label: '挑战', value: '挑战' }
]

Page({
  data: {
    scene: 'search',
    keyword: '',
    activeTag: '',
    activeCity: '',
    sceneChips: [
      { label: '亲子友好', value: '亲子友好' },
      { label: '夜景散步', value: '夜景' },
      { label: '摄影打卡', value: '摄影' },
      { label: '咖啡探店', value: '咖啡' }
    ],
    query: { distance: '', duration: '', difficulty: '', tag: '' },
    filterPills: [
      { key: 'distance', label: '距离', value: '', text: '距离' },
      { key: 'duration', label: '时长', value: '', text: '时长' },
      { key: 'difficulty', label: '难度', value: '', text: '难度' },
      { key: 'tag', label: '标签', value: '', text: '主题标签' }
    ],
    filterOptions: [],
    activeFilter: '',
    activeFilterTitle: '',
    showFilter: false,
    routes: [],
    page: 1,
    size: 10,
    total: 0,
    hasMore: true,
    loading: true,
    loadingMore: false,
    offline: false,
    errorMessage: '',
    searchFocus: false
  },

  onLoad(options) {
    if (!auth.requireLogin('/pages/routes/list')) return
    const scene = (options && options.scene) || 'search'
    const keyword = (options && options.keyword) || ''
    const tag = options && options.tag ? decodeURIComponent(options.tag) : ''
    const query = Object.assign({}, this.data.query, { tag })
    this.setData({
      scene,
      keyword,
      activeTag: tag,
      query,
      searchFocus: !!(options && options.focus)
    })
    wx.setNavigationBarTitle({ title: scene === 'favorites' ? '我的收藏' : '路线库' })
    this.syncFilterPills()
    this.loadTags()
    this.loadRoutes(true)
  },

  onPullDownRefresh() {
    this.loadRoutes(true).finally(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loadingMore && !this.data.loading) this.loadRoutes(false)
  },

  async loadTags() {
    try {
      const data = await get('/meta/interests', {}, { silent: true })
      const raw = Array.isArray(data) ? data : ((data && (data.records || data.list)) || [])
      const tags = raw.map((t) => (typeof t === 'string' ? t : (t.name || t.label))).filter(Boolean)
      this.data.tagOptions = tags
    } catch (e) {
      this.data.tagOptions = INTEREST_FALLBACK.map((t) => t.name)
    }
  },

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  onSearch() {
    this.loadRoutes(true)
  },

  clearSearch() {
    this.setData({ keyword: '' })
    this.loadRoutes(true)
  },

  openFilter(e) {
    const key = e.currentTarget.dataset.key
    let options = []
    let title = ''
    if (key === 'distance') {
      options = DISTANCE_OPTIONS
      title = '选择步行距离'
    } else if (key === 'duration') {
      options = DURATION_OPTIONS
      title = '选择预计时长'
    } else if (key === 'difficulty') {
      options = DIFFICULTY_OPTIONS
      title = '选择路线难度'
    } else {
      const tags = this.data.tagOptions && this.data.tagOptions.length ? this.data.tagOptions : INTEREST_FALLBACK.map((t) => t.name)
      options = [{ label: '不限标签', value: '' }].concat(tags.map((tag) => ({ label: tag, value: tag })))
      title = '挑一个主题'
    }
    this.setData({ showFilter: true, activeFilter: key, activeFilterTitle: title, filterOptions: options })
  },

  closeFilter() {
    this.setData({ showFilter: false })
  },

  selectFilter(e) {
    const value = e.currentTarget.dataset.value
    const key = this.data.activeFilter
    const query = Object.assign({}, this.data.query)
    query[key] = value
    this.setData({
      query,
      showFilter: false,
      activeTag: key === 'tag' ? value : this.data.activeTag
    })
    this.syncFilterPills()
    this.loadRoutes(true)
  },

  resetFilters() {
    const query = { distance: '', duration: '', difficulty: '', tag: '' }
    this.setData({ query, activeTag: '', showFilter: false })
    this.syncFilterPills()
    this.loadRoutes(true)
  },

  syncFilterPills() {
    const q = this.data.query
    const pillText = (list, value, fallback) => {
      const found = list.find((item) => String(item.value) === String(value))
      return found && found.value !== '' ? found.label : fallback
    }
    const pills = [
      { key: 'distance', label: '距离', value: q.distance, text: pillText(DISTANCE_OPTIONS, q.distance, '距离') },
      { key: 'duration', label: '时长', value: q.duration, text: pillText(DURATION_OPTIONS, q.duration, '时长') },
      { key: 'difficulty', label: '难度', value: q.difficulty, text: pillText(DIFFICULTY_OPTIONS, q.difficulty, '难度') },
      { key: 'tag', label: '标签', value: q.tag, text: q.tag || '主题标签' }
    ]
    this.setData({ filterPills: pills })
  },

  currentParams() {
    const q = this.data.query
    const loc = getApp().getLocation ? getApp().getLocation() : null
    const params = { page: this.data.page, size: this.data.size }
    if (this.data.keyword) params.keyword = this.data.keyword.trim()
    if (q.distance !== '') params.distance = q.distance
    if (q.duration !== '') params.duration = q.duration
    if (q.difficulty) params.difficulty = q.difficulty
    if (q.tag) params.tag = q.tag
    if (loc) {
      params.lat = loc.latitude
      params.lng = loc.longitude
    }
    return params
  },

  async loadRoutes(reset) {
    if (reset) {
      this.setData({ page: 1, loading: true, errorMessage: '', routes: reset && this.data.scene === 'favorites' ? [] : this.data.routes })
    } else {
      this.setData({ loadingMore: true })
    }
    const page = reset ? 1 : this.data.page + 1
    const params = this.currentParams()
    params.page = page
    const path = this.data.scene === 'favorites' ? '/routes/favorites' : '/routes/search'
    try {
      const data = await get(path, params, { silent: true })
      const paged = pageData(data)
      const normalized = paged.records.map(normalizeRoute)
      const list = this.decorate(normalized)
      const routes = reset ? list : this.data.routes.concat(list)
      this.setData({
        routes,
        page,
        total: paged.total,
        hasMore: paged.hasMore,
        loading: false,
        loadingMore: false,
        offline: false,
        errorMessage: ''
      })
    } catch (e) {
      if (e.code === 401) return
      const fallback = this.demoRoutes()
      const routes = reset ? fallback : this.data.routes
      this.setData({
        routes,
        total: routes.length,
        hasMore: false,
        loading: false,
        loadingMore: false,
        offline: true,
        errorMessage: '本地服务未连接，展示可浏览的样张路线'
      })
    }
  },

  demoRoutes() {
    if (this.data.scene === 'favorites') {
      return this.decorate(demo.routes.filter((r) => r.favorite).map(normalizeRoute))
    }
    const q = this.data.query
    const filters = {
      keyword: this.data.keyword,
      distance: q.distance,
      duration: q.duration,
      difficulty: q.difficulty,
      tag: q.tag
    }
    return this.decorate(demo.filterRoutes(filters).map(normalizeRoute))
  },

  decorate(list) {
    return list.map((route, index) => Object.assign({}, route, {
      indexText: `${index + 1 < 10 ? '0' : ''}${index + 1}`,
      tagLine: (route.tags || []).join(' / '),
      showFavorite: this.data.scene === 'favorites'
    }))
  },

  clearTag() {
    const query = Object.assign({}, this.data.query, { tag: '' })
    this.setData({ query, activeTag: '' })
    this.syncFilterPills()
    this.loadRoutes(true)
  },

  pickScene(e) {
    const tag = e.currentTarget.dataset.tag
    if (this.data.query.tag === tag) {
      this.clearTag()
      return
    }
    const query = Object.assign({}, this.data.query, { tag })
    this.setData({ query, activeTag: tag })
    this.syncFilterPills()
    this.loadRoutes(true)
  },

  retry() {
    this.loadRoutes(true)
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/routes/detail?id=${id}` })
  },

  goCustomRoute() {
    wx.navigateTo({ url: '/pages/routes/custom' })
  },

  goHome() {
    wx.switchTab({ url: '/pages/index/index' })
  },

  noop() {}
})
