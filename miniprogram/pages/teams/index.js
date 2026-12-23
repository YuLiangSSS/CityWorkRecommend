const { get } = require('../../utils/request')
const { normalizeTeam, pageData } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')

const STATUS_TABS = [
  { label: '全部', value: '' },
  { label: '招募中', value: 'RECRUITING' },
  { label: '进行中', value: 'ONGOING' },
  { label: '已结束', value: 'FINISHED' }
]
const CITIES = ['全部城市', '杭州', '上海']

Page({
  data: {
    statusTabs: STATUS_TABS,
    status: '',
    city: '',
    routeId: '',
    routeTitle: '',
    cityOptions: CITIES,
    teams: [],
    routes: [],
    showRouteFilter: false,
    loading: true,
    loadingMore: false,
    offline: false,
    page: 1,
    size: 10,
    total: 0,
    hasMore: true,
    user: {},
    mineOnly: false
  },

  onLoad() {
    if (!auth.requireLogin('/pages/teams/index')) return
    this.setData({ user: auth.getUser() || {} })
    if (wx.getStorageSync('citywalk_teams_mine')) {
      wx.removeStorageSync('citywalk_teams_mine')
      this.setData({ mineOnly: true })
    }
    this.loadRoutes()
    this.loadTeams(true)
  },

  onShow() {
    if (auth.isLoggedIn() && !this.data.loading) {
      this.loadTeams(true)
    }
  },

  onPullDownRefresh() {
    this.loadTeams(true).finally(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.hasMore && !this.data.loading && !this.data.loadingMore) this.loadTeams(false)
  },

  async loadRoutes() {
    try {
      const data = await get('/routes/hot', { limit: 12 }, { silent: true })
      const routes = pageData(data).records.map((r) => ({
        id: r.id,
        title: r.title || r.name,
        city: r.city
      }))
      this.setData({ routes })
    } catch (e) {
      this.setData({ routes: demo.routes.map((r) => ({ id: r.id, title: r.title, city: r.city })) })
    }
  },

  selectStatus(e) {
    const status = e.currentTarget.dataset.status
    if (status === this.data.status) return
    this.setData({ status, teams: [] })
    this.loadTeams(true)
  },

  selectCity(e) {
    const city = e.currentTarget.dataset.city
    if (city === this.data.city) return
    this.setData({ city, teams: [] })
    this.loadTeams(true)
  },

  openRouteFilter() {
    this.setData({ showRouteFilter: true })
  },

  closeRouteFilter() {
    this.setData({ showRouteFilter: false })
  },

  selectRoute(e) {
    const id = e.currentTarget.dataset.id
    const title = e.currentTarget.dataset.title || ''
    this.setData({ routeId: id, routeTitle: title, showRouteFilter: false, teams: [] })
    this.loadTeams(true)
  },

  clearRoute() {
    this.setData({ routeId: '', routeTitle: '', showRouteFilter: false, teams: [] })
    this.loadTeams(true)
  },

  async loadTeams(reset) {
    if (reset) {
      this.setData({ loading: true })
    } else {
      this.setData({ loadingMore: true })
    }
    const page = reset ? 1 : this.data.page + 1
    const params = { page, size: this.data.size }
    if (this.data.status) params.status = this.data.status
    if (this.data.city) params.city = this.data.city
    if (this.data.routeId) params.routeId = this.data.routeId
    try {
      const path = this.data.mineOnly ? '/teams/mine' : '/teams'
      const data = await get(path, params, { silent: true })
      const paged = pageData(data)
      const list = paged.records.map(normalizeTeam).map(this.decorateTeam)
      this.setData({
        teams: reset ? list : this.data.teams.concat(list),
        page,
        total: paged.total,
        hasMore: paged.hasMore,
        loading: false,
        loadingMore: false,
        offline: false
      })
    } catch (e) {
      if (e.code === 401) return
      const list = this.demoTeams()
      this.setData({
        teams: reset ? list : this.data.teams,
        total: list.length,
        hasMore: false,
        loading: false,
        loadingMore: false,
        offline: true
      })
    }
  },

  demoTeams() {
    let list = demo.teams.slice()
    if (this.data.status) {
      const statusMap = { RECRUITING: ['RECRUITING'], ONGOING: ['ONGOING', 'STARTED'], FINISHED: ['FINISHED', 'ENDED'] }
      list = list.filter((t) => (statusMap[this.data.status] || [this.data.status]).indexOf(t.status) > -1)
    }
    if (this.data.city) list = list.filter((t) => (t.route && t.route.city) === this.data.city || t.city === this.data.city)
    if (this.data.routeId) list = list.filter((t) => String(t.routeId) === String(this.data.routeId))
    return list.map(normalizeTeam).map(this.decorateTeam)
  },

  decorateTeam(team) {
    const start = new Date(String(team.startTime || '').replace(/-/g, '/').replace('T', ' '))
    const valid = !isNaN(start.getTime())
    const week = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
    const avatars = (team.members || []).slice(0, 3).map((m, index) => ({
      id: m.id || index,
      url: m.avatar || fmt.avatarFallback()
    }))
    if (!avatars.length) avatars.push({ id: 'leader', url: team.leaderAvatar || fmt.avatarFallback() })
    const status = String(team.status || '').toUpperCase()
    return Object.assign({}, team, {
      month: valid ? monthNames[start.getMonth()] : 'TBD',
      day: valid ? `${start.getDate()}`.padStart(2, '0') : '--',
      week: valid ? week[start.getDay()] : '',
      time: valid ? `${start.getHours() < 10 ? '0' : ''}${start.getHours()}:${start.getMinutes() < 10 ? '0' : ''}${start.getMinutes()}` : '时间待定',
      avatars,
      filledPercent: Math.min(100, Math.round(team.currentMembers / team.maxMembers * 100)),
      statusTone: status === 'RECRUITING' ? 'recruiting' : (status === 'ONGOING' || status === 'STARTED' ? 'ongoing' : 'finished'),
      isLeaderMark: team.isLeader
    })
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/teams/detail?id=${id}` })
  },

  goCreate() {
    wx.navigateTo({ url: '/pages/teams/create' })
  },

  showAllTeams() {
    this.setData({ mineOnly: false, teams: [] })
    this.loadTeams(true)
  },

  retry() {
    this.loadTeams(true)
  },

  noop() {}
})
