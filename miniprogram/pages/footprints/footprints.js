const { get } = require('../../utils/request')
const { normalizeFootprint, pageData, pick } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')

Page({
  data: {
    loading: true,
    offline: false,
    markers: [],
    polyline: [],
    includePoints: [],
    mapLat: 30.255,
    mapLng: 120.144,
    points: [],
    records: [],
    recordCount: 0,
    cityCount: 0,
    totalDistance: '',
    routeGroups: [],
    activeRoute: '',
    filteredRecords: []
  },

  onLoad() {
    if (!auth.requireLogin('/pages/footprints/footprints')) return
    this.loadFootprints()
  },

  onPullDownRefresh() {
    this.loadFootprints().finally(() => wx.stopPullDownRefresh())
  },

  async loadFootprints() {
    this.setData({ loading: true })
    let offline = false
    let footprint = null
    let records = []
    try {
      const mapData = await get('/footprints/map', {}, { silent: true })
      footprint = normalizeFootprint(mapData)
    } catch (e) {
      if (e.code === 401) return
      footprint = normalizeFootprint(demo.footprintMap)
      offline = true
    }
    try {
      const checkinData = await get('/checkins/my', { size: 100 }, { silent: true })
      records = pageData(checkinData).records.map(this.normalizeRecord)
    } catch (e) {
      records = demo.checkinRecords.map(this.normalizeRecord)
      offline = true
    }
    if (!records.length && footprint.points.length) {
      records = footprint.points.map((point, index) => this.normalizeRecord({
        id: point.id || `p-${index}`,
        spotName: point.name,
        routeId: point.routeId,
        routeTitle: point.routeTitle,
        createdAt: point.createdAt,
        address: point.address
      }))
    }
    this.applyData(footprint, records, offline)
  },

  normalizeRecord(raw) {
    const item = raw || {}
    const spot = item.spot || item.spotInfo || {}
    return {
      id: pick(item, ['id', 'checkinId'], `checkin-${Math.random()}`),
      spotId: pick(item, ['spotId'], spot.id || ''),
      spotName: pick(item, ['spotName'], spot.name || '打卡点'),
      routeId: pick(item, ['routeId'], ''),
      routeTitle: pick(item, ['routeTitle', 'routeName'], spot.routeTitle || '城市漫游'),
      address: pick(item, ['address', 'location'], ''),
      timeText: fmt.formatDateTimeCN(pick(item, ['createdAt', 'checkinTime', 'createTime'], '')),
      dateText: fmt.formatDate(pick(item, ['createdAt', 'checkinTime', 'createTime'], '')),
      latitude: pick(item, ['latitude', 'lat'], ''),
      longitude: pick(item, ['longitude', 'lng'], '')
    }
  },

  applyData(footprint, records, offline) {
    const points = footprint.points || []
    const includePoints = points.map((p) => ({ latitude: p.latitude, longitude: p.longitude }))
    const markers = points.map((p, index) => ({
      id: index + 1,
      latitude: p.latitude,
      longitude: p.longitude,
      iconPath: index === 0 ? '/assets/images/marker-start.png' : '/assets/images/marker-done.png',
      width: 27,
      height: 34,
      callout: {
        content: p.name,
        color: '#22342C',
        fontSize: 11,
        padding: 5,
        borderRadius: 5,
        bgColor: '#FFFDF7',
        display: 'BYCLICK'
      }
    }))
    let polyline = []
    if (footprint.polylines && footprint.polylines.length) {
      polyline = footprint.polylines
    } else if (footprint.polyline && footprint.polyline.length > 1) {
      polyline = [{
        points: footprint.polyline,
        color: '#1F4E3DAA',
        width: 4,
        arrowLine: true,
        borderColor: '#F7F3E8',
        borderWidth: 1
      }]
    }
    const routeMap = {}
    records.forEach((r) => {
      if (!routeMap[r.routeId]) routeMap[r.routeId] = { id: r.routeId, title: r.routeTitle, count: 0 }
      routeMap[r.routeId].count += 1
    })
    const routeGroups = Object.keys(routeMap).map((key) => routeMap[key])
    this.setData({
      loading: false,
      offline,
      markers,
      polyline,
      includePoints,
      points,
      mapLat: points[0] ? points[0].latitude : 30.255,
      mapLng: points[0] ? points[0].longitude : 120.144,
      records,
      filteredRecords: records,
      recordCount: records.length,
      cityCount: footprint.cityCount || routeGroups.length || 1,
      totalDistance: footprint.totalDistance ? fmt.formatDistance(footprint.totalDistance) : `${Math.max(records.length * 1.8, 0).toFixed(1)}km`,
      routeGroups
    })
  },

  filterByRoute(e) {
    const id = e.currentTarget.dataset.id
    const filtered = id ? this.data.records.filter((r) => String(r.routeId) === String(id)) : this.data.records
    this.setData({ activeRoute: id, filteredRecords: filtered })
  },

  openSpot(e) {
    const item = this.data.filteredRecords[Number(e.currentTarget.dataset.index)]
    if (!item) return
    if (item.latitude && item.longitude) {
      wx.openLocation({
        latitude: Number(item.latitude),
        longitude: Number(item.longitude),
        name: item.spotName,
        address: item.address || item.routeTitle,
        scale: 17
      })
    } else if (item.routeId) {
      wx.navigateTo({ url: `/pages/routes/detail?id=${item.routeId}` })
    }
  },

  goRoute(e) {
    const id = e.currentTarget.dataset.id
    if (id) wx.navigateTo({ url: `/pages/routes/detail?id=${id}` })
  },

  goExplore() {
    wx.navigateTo({ url: '/pages/routes/list' })
  },

  recenter() {
    if (!this.data.points.length) return
    this.setData({ mapLat: this.data.points[0].latitude, mapLng: this.data.points[0].longitude })
    wx.showToast({ title: '已回到最新足迹', icon: 'none' })
  },

  retry() {
    this.loadFootprints()
  }
})
