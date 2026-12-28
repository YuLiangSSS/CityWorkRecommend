const { get } = require('../../utils/request')
const { normalizeTeam, pageData } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const auth = require('../../utils/auth')

const FILTERS = [
  { label: '全部', value: 'all' },
  { label: '我创建的', value: 'created' },
  { label: '我参加的', value: 'joined' }
]

Page({
  data: {
    filters: FILTERS,
    filter: 'all',
    filterTitle: '我的全部队伍',
    teams: [],
    allTeams: [],
    total: 0,
    createdCount: 0,
    joinedCount: 0,
    loading: true,
    offline: false,
    user: {}
  },

  onLoad() {
    if (!auth.requireLogin('/pages/teams/mine')) return
    this.setData({ user: auth.getUser() || {} })
    this.loadTeams()
  },

  onShow() {
    if (auth.isLoggedIn() && !this.data.loading) this.loadTeams()
  },

  onPullDownRefresh() {
    this.loadTeams().finally(() => wx.stopPullDownRefresh())
  },

  async loadTeams() {
    this.setData({ loading: true })
    try {
      const data = await get('/teams/mine', { page: 1, size: 100 }, { silent: true })
      const paged = pageData(data)
      const all = paged.records.map(normalizeTeam).map((team) => this.decorateTeam(team))
        .filter((team) => team.isLeader || team.myStatus !== 'PENDING')
      const createdCount = all.filter((team) => team.isLeader).length
      const joinedCount = all.filter((team) => !team.isLeader).length
      this.setData({
        allTeams: all,
        teams: this.filterTeams(all, this.data.filter),
        total: all.length,
        createdCount,
        joinedCount,
        loading: false,
        offline: false
      })
      wx.setNavigationBarTitle({ title: '我的队伍' })
    } catch (e) {
      if (e.code === 401) return
      this.setData({ teams: [], allTeams: [], total: 0, loading: false, offline: true })
    }
  },

  filterTeams(list, filter) {
    if (filter === 'created') return list.filter((team) => team.isLeader)
    if (filter === 'joined') return list.filter((team) => !team.isLeader)
    return list
  },

  selectFilter(e) {
    const value = e.currentTarget.dataset.value
    if (value === this.data.filter) return
    const titles = { all: '我的全部队伍', created: '我创建的队伍', joined: '我参加的队伍' }
    this.setData({ filter: value, filterTitle: titles[value] || '我的队伍', teams: this.filterTeams(this.data.allTeams, value) })
  },

  decorateTeam(team) {
    const userId = this.data.user && this.data.user.id
    const isLeader = !!(team.isLeader || (team.leader && String(team.leader.id) === String(userId)) || String(team.leaderId) === String(userId))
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
      isLeader,
      month: valid ? monthNames[start.getMonth()] : 'TBD',
      day: valid ? `${start.getDate()}`.padStart(2, '0') : '--',
      week: valid ? week[start.getDay()] : '',
      time: valid ? `${start.getHours() < 10 ? '0' : ''}${start.getHours()}:${start.getMinutes() < 10 ? '0' : ''}${start.getMinutes()}` : '时间待定',
      avatars,
      filledPercent: Math.min(100, Math.round(team.currentMembers / team.maxMembers * 100)),
      statusTone: status === 'RECRUITING' ? 'recruiting' : (status === 'ONGOING' || status === 'STARTED' ? 'ongoing' : 'finished')
    })
  },

  goDetail(e) {
    wx.navigateTo({ url: `/pages/teams/detail?id=${e.currentTarget.dataset.id}` })
  },

  goCreate() {
    wx.navigateTo({ url: '/pages/teams/create' })
  },

  goLobby() {
    wx.switchTab({ url: '/pages/teams/index' })
  },

  retry() {
    this.loadTeams()
  },

  noop() {}
})
