const { get, post } = require('../../utils/request')
const { pageData, normalizeRoute, normalizeCredit } = require('../../utils/adapters')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')
const { requestTeamMessages } = require('../../utils/subscribe')

Page({
  data: {
    routes: [],
    routeId: '',
    routeTitle: '',
    selectedCover: '',
    title: '',
    startDate: '',
    startClock: '09:30',
    minDate: '',
    maxMembers: 6,
    memberIndex: 4,
    memberOptions: [2, 3, 4, 5, 6, 7, 8, 9, 10, 12],
    meetingPoint: '',
    meetingLat: 0,
    meetingLng: 0,
    description: '',
    showRoutePicker: false,
    loadingRoutes: true,
    submitting: false,
    creditTip: '发起即冻结 10 信用分契约金，按时成行后自动返还',
    canCreateTeam: true,
    isVip: false
  },

  onLoad(options) {
    if (!auth.requireLogin('/pages/teams/create')) return
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const dateStr = this.dateString(tomorrow)
    const minDate = this.dateString(new Date())
    const routeId = (options && options.routeId) || ''
    const routeTitle = options && options.routeTitle ? decodeURIComponent(options.routeTitle) : ''
    this.setData({
      startDate: dateStr,
      minDate,
      routeId,
      routeTitle,
      title: routeTitle ? `${routeTitle} · 周末散步局` : ''
    })
    this.loadRoutes()
    this.loadCredit()
  },

  dateString(d) {
    const pad = (n) => (n < 10 ? `0${n}` : n)
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  },

  async loadRoutes() {
    try {
      const data = await get('/routes/hot', { limit: 20 }, { silent: true })
      const routes = pageData(data).records.map(normalizeRoute).map((r) => ({
        id: r.id,
        title: r.title,
        city: r.city,
        cover: r.cover,
        distanceText: r.distanceText,
        durationText: r.durationText,
        centerLat: r.centerLat,
        centerLng: r.centerLng
      }))
      this.setData({ routes, loadingRoutes: false })
      if (this.data.routeId) {
        const route = routes.find((r) => String(r.id) === String(this.data.routeId))
        if (route) this.setData({ routeTitle: route.title, selectedCover: route.cover, meetingLat: route.centerLat, meetingLng: route.centerLng })
      }
    } catch (e) {
      const routes = demo.routes.map((r) => ({
        id: r.id,
        title: r.title,
        city: r.city,
        cover: r.cover,
        distanceText: `${r.distance}km`,
        durationText: `${r.duration}分钟`,
        centerLat: r.spots[0].latitude,
        centerLng: r.spots[0].longitude
      }))
      const selected = routes.find((r) => String(r.id) === String(this.data.routeId))
      this.setData({
        routes,
        loadingRoutes: false,
        selectedCover: selected ? selected.cover : this.data.selectedCover,
        routeTitle: selected ? selected.title : this.data.routeTitle,
        meetingLat: selected ? selected.centerLat : this.data.meetingLat,
        meetingLng: selected ? selected.centerLng : this.data.meetingLng
      })
    }
  },

  async loadCredit() {
    try {
      const data = await get('/users/me/credit', {}, { silent: true })
      const credit = normalizeCredit(data)
      const user = auth.getUser() || {}
      this.setData({
        canCreateTeam: credit.canCreateTeam,
        isVip: Number(user.vipLevel || 0) > 0,
        creditTip: credit.canCreateTeam ? '发起即冻结 10 信用分契约金，按时成行后自动返还' : '信用分需达到 80 才能发起组队'
      })
    } catch (e) {}
  },

  onTitleInput(e) {
    this.setData({ title: e.detail.value })
  },

  onDescriptionInput(e) {
    this.setData({ description: e.detail.value })
  },

  onDateChange(e) {
    this.setData({ startDate: e.detail.value })
  },

  onClockChange(e) {
    this.setData({ startClock: e.detail.value })
  },

  onMemberChange(e) {
    const index = Number(e.detail.value)
    this.setData({ memberIndex: index, maxMembers: Number(this.data.memberOptions[index]) })
  },

  openRoutePicker() {
    this.setData({ showRoutePicker: true })
  },

  closeRoutePicker() {
    this.setData({ showRoutePicker: false })
  },

  selectRoute(e) {
    const index = Number(e.currentTarget.dataset.index)
    const route = this.data.routes[index]
    if (!route) return
    const title = this.data.title
    const autoTitle = !title || this.data.routeTitle && title.indexOf(this.data.routeTitle) === 0
    this.setData({
      routeId: route.id,
      routeTitle: route.title,
      selectedCover: route.cover,
      showRoutePicker: false,
      meetingLat: route.centerLat,
      meetingLng: route.centerLng,
      title: autoTitle ? `${route.title} · 周末散步局` : title
    })
  },

  chooseMeetingPoint() {
    wx.chooseLocation({
      success: (res) => {
        this.setData({
          meetingPoint: res.name || res.address,
          meetingLat: res.latitude,
          meetingLng: res.longitude
        })
      },
      fail: (err) => {
        if (err && err.errMsg && err.errMsg.indexOf('cancel') > -1) return
        wx.showModal({
          title: '需要位置权限',
          content: '选择集合点需要在设置中开启位置权限。',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) wx.openSetting()
          }
        })
      }
    })
  },

  onMeetingInput(e) {
    this.setData({ meetingPoint: e.detail.value })
  },

  validate() {
    if (!this.data.routeId) {
      wx.showToast({ title: '请先选择一条路线', icon: 'none' })
      return false
    }
    if (!this.data.title.trim()) {
      wx.showToast({ title: '给队伍起一个名字', icon: 'none' })
      return false
    }
    if (!this.data.startDate || !this.data.startClock) {
      wx.showToast({ title: '请选择出发时间', icon: 'none' })
      return false
    }
    const time = new Date(`${this.data.startDate.replace(/-/g, '/')} ${this.data.startClock}:00`)
    if (isNaN(time.getTime()) || time.getTime() <= Date.now()) {
      wx.showToast({ title: '出发时间需要晚于现在', icon: 'none' })
      return false
    }
    if (!this.data.meetingPoint.trim()) {
      wx.showToast({ title: '请选择或填写集合点', icon: 'none' })
      return false
    }
    if (!this.data.canCreateTeam) {
      wx.showToast({ title: '信用分需达到 80 才能发起组队', icon: 'none' })
      return false
    }
    return true
  },

  async submit() {
    if (this.data.submitting || !this.validate()) return
    if (!this.data.meetingLat || !this.data.meetingLng) {
      const route = this.data.routes.find((r) => String(r.id) === String(this.data.routeId))
      if (route && route.centerLat && route.centerLng) {
        this.setData({ meetingLat: route.centerLat, meetingLng: route.centerLng })
      }
    }
    this.setData({ submitting: true })
    try {
      await requestTeamMessages()
      const data = await post('/teams', {
        routeId: this.data.routeId,
        title: this.data.title.trim(),
        startTime: `${this.data.startDate} ${this.data.startClock}:00`,
        maxMembers: this.data.maxMembers,
        meetingPoint: this.data.meetingPoint.trim(),
        meetingLat: Number(this.data.meetingLat) || 0,
        meetingLng: Number(this.data.meetingLng) || 0,
        description: this.data.description.trim()
      }, { loading: '正在发起队伍' })
      const id = data && (data.id || data.teamId)
      wx.showToast({ title: '队伍已创建', icon: 'none' })
      setTimeout(() => {
        if (id) wx.redirectTo({ url: `/pages/teams/detail?id=${id}&created=1` })
        else wx.navigateBack()
      }, 350)
    } catch (e) {
      if (e.code === 401) return
      wx.showModal({
        title: '创建没有完成',
        content: e.message || '请检查本地服务是否启动后重试。',
        showCancel: false
      })
    } finally {
      this.setData({ submitting: false })
    }
  },

  noop() {}
})
