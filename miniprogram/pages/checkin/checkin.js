const { get, post } = require('../../utils/request')
const { pick, normalizeSpot, normalizeCoupon } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')

Page({
  data: {
    routeId: '',
    routeTitle: '路线打卡',
    teamId: '',
    progress: null,
    spots: [],
    selectedIndex: 0,
    selectedSpot: null,
    location: null,
    locationText: '正在获取位置',
    accuracyText: '',
    distance: null,
    distanceText: '定位后计算距离',
    withinFence: false,
    locating: true,
    loading: true,
    offline: false,
    checking: false,
    checkedCount: 0,
    totalCount: 0,
    percent: 0,
    mapLat: 30.255,
    mapLng: 120.144,
    markers: [],
    circles: [],
    errorTip: '',
    showSuccess: false,
    nearbyCoupons: [],
    couponLoading: false
  },

  onLoad(options) {
    if (!auth.requireLogin('/pages/checkin/checkin')) return
    const routeId = options && options.routeId ? options.routeId : ''
    const title = options && options.title ? decodeURIComponent(options.title) : '路线打卡'
    const teamId = (options && options.teamId) || ''
    if (!routeId) {
      this.setData({ loading: false, errorTip: '缺少路线编号，请从路线详情进入打卡。' })
      return
    }
    this.setData({ routeId, routeTitle: title, teamId })
    wx.setNavigationBarTitle({ title: '路线打卡' })
    this.loadProgress()
    this.locate()
  },

  async loadProgress() {
    try {
      const data = await get(`/checkins/route/${this.data.routeId}/progress`, {}, { silent: true })
      this.applyProgress(data, false)
    } catch (e) {
      if (e.code === 401) return
      if (String(this.data.routeId) === '1') {
        this.applyProgress(demo.checkinProgress, true)
      } else {
        const fallback = {
          routeTitle: this.data.routeTitle,
          total: 0,
          checked: 0,
          spots: []
        }
        this.applyProgress(fallback, true)
      }
    }
  },

  applyProgress(data, offline) {
    const spotsRaw = pick(data, ['spots', 'spotProgress', 'progressList', 'waypoints'], []) || []
    const spots = (Array.isArray(spotsRaw) ? spotsRaw : []).map((spot, index) => normalizeSpot(spot, index))
    let checkedCount = Number(pick(data, ['checkedCount', 'completedCount', 'checked'], -1))
    if (isNaN(checkedCount) || checkedCount < 0) checkedCount = spots.filter((s) => s.checked).length
    const total = Number(pick(data, ['total', 'totalCount', 'totalSpots'], spots.length)) || spots.length
    let selectedIndex = spots.findIndex((s) => !s.checked)
    if (selectedIndex < 0) selectedIndex = 0
    const selectedSpot = spots[selectedIndex] || null
    const progress = {
      routeTitle: pick(data, ['routeTitle', 'title'], this.data.routeTitle),
      checkedCount,
      total
    }
    this.setData({
      progress,
      spots,
      selectedIndex,
      selectedSpot,
      checkedCount,
      totalCount: total,
      percent: total ? Math.round(checkedCount / total * 100) : 0,
      routeTitle: progress.routeTitle || this.data.routeTitle,
      loading: false,
      offline
    })
    this.updateMap()
    this.computeDistance()
  },

  async locate() {
    this.setData({ locating: true, errorTip: '' })
    wx.getLocation({
      type: 'gcj02',
      isHighAccuracy: true,
      highAccuracyExpireTime: 5000,
      success: (res) => {
        const location = {
          latitude: res.latitude,
          longitude: res.longitude,
          accuracy: Number(res.accuracy || res.horizontalAccuracy || 0)
        }
        getApp().setLocation(location)
        this.setData({
          location,
          locating: false,
          locationText: '已获取当前位置',
          accuracyText: location.accuracy ? `精度约 ${Math.round(location.accuracy)} 米` : '精度信息未知'
        })
        this.updateMap()
        this.computeDistance()
        if (location.accuracy > 100) {
          this.setData({ errorTip: '当前定位精度较低，建议走到开阔处并重新定位后再打卡。' })
        }
      },
      fail: (err) => {
        this.setData({
          locating: false,
          locationText: '暂未获取定位',
          accuracyText: '',
          distanceText: '请先开启定位',
          errorTip: '暂未获取到当前位置。请检查系统定位与微信位置权限后重试。'
        })
      }
    })
  },

  updateMap() {
    const spots = this.data.spots
    const selected = spots[this.data.selectedIndex]
    const location = this.data.location
    const lat = location ? location.latitude : (selected ? selected.latitude : 30.255)
    const lng = location ? location.longitude : (selected ? selected.longitude : 120.144)
    const markers = spots.filter((s) => s.latitude && s.longitude).map((spot, index) => ({
      id: index + 1,
      latitude: spot.latitude,
      longitude: spot.longitude,
      iconPath: spot.checked ? '/assets/images/marker-done.png' : '/assets/images/marker-spot.png',
      width: 28,
      height: 35,
      callout: {
        content: spot.name,
        color: '#22342C',
        fontSize: 11,
        padding: 5,
        borderRadius: 95,
        bgColor: '#FFFDF7',
        display: 'ALWAYS'
      }
    }))
    this.setData({
      mapLat: lat,
      mapLng: lng,
      markers,
      circles: selected && selected.latitude ? [{
        latitude: selected.latitude,
        longitude: selected.longitude,
        radius: 50,
        color: '#E66A3CAA',
        fillColor: '#E66A3C22',
        strokeWidth: 2
      }] : []
    })
  },

  haversine(lat1, lng1, lat2, lng2) {
    const toRad = (d) => d * Math.PI / 180
    const R = 6371000
    const dLat = toRad(lat2 - lat1)
    const dLng = toRad(lng2 - lng1)
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  },

  computeDistance() {
    const selected = this.data.spots[this.data.selectedIndex]
    const location = this.data.location
    if (!selected || !location) {
      this.setData({ distance: null, distanceText: '定位后计算距离', withinFence: false })
      return
    }
    const distance = Math.round(this.haversine(location.latitude, location.longitude, selected.latitude, selected.longitude))
    this.setData({
      distance,
      distanceText: distance > 1000 ? `${(distance / 1000).toFixed(1)}km` : `${distance} 米`,
      withinFence: distance <= 50
    })
    if (distance <= 50) {
      this.setData({ errorTip: '' })
    }
  },

  selectSpot(e) {
    const index = Number(e.currentTarget.dataset.index)
    const spot = this.data.spots[index]
    if (!spot) return
    this.setData({ selectedIndex: index, selectedSpot: spot })
    this.updateMap()
    this.computeDistance()
  },

  async checkin() {
    const selected = this.data.spots[this.data.selectedIndex]
    if (!selected) {
      wx.showToast({ title: '请选择一个打卡点', icon: 'none' })
      return
    }
    if (selected.checked) {
      wx.showToast({ title: '这个点已经打过卡了', icon: 'none' })
      return
    }
    if (!this.data.location) {
      wx.showToast({ title: '需要先获取当前位置', icon: 'none' })
      this.locate()
      return
    }
    if (this.data.distance === null) this.computeDistance()
    if (this.data.distance > 50) {
      wx.showModal({
        title: '还没走进打卡范围',
        content: `你距离「${selected.name}」还有 ${this.data.distanceText}，请走到 50 米范围内再试。`,
        confirmText: '重新定位',
        cancelText: '知道了',
        success: (res) => { if (res.confirm) this.locate() }
      })
      return
    }
    if (this.data.checking) return
    this.setData({ checking: true, errorTip: '' })
    try {
      const payload = {
        routeId: this.data.routeId,
        spotId: selected.id,
        lat: this.data.location.latitude,
        lng: this.data.location.longitude,
        accuracy: this.data.location.accuracy
      }
      if (this.data.teamId) payload.teamId = this.data.teamId
      const result = await post('/checkins', payload, { loading: '正在确认位置' })
      const checkinStatus = String((result && result.status) || 'SUCCESS').toUpperCase()
      if (checkinStatus === 'REVIEW') {
        this.setData({
          errorTip: (result && result.message) || '定位精度较低，本次打卡已转人工复核。'
        })
        wx.showModal({
          title: '已提交人工复核',
          content: (result && result.message) || '定位精度偏低，打卡记录已提交人工复核，请等待审核结果。',
          showCancel: false
        })
        this.loadProgress()
        return
      }
      wx.showToast({ title: '打卡成功', icon: 'success' })
      this.setData({ showSuccess: true, nearbyCoupons: [] })
      this.loadNearbyCoupons(selected)
      this.loadProgress()
    } catch (e) {
      if (e.code === 401) return
      const message = e.message || '打卡失败，请稍后再试。'
      this.setData({ errorTip: message })
      wx.showModal({ title: '打卡未完成', content: message, showCancel: false })
    } finally {
      this.setData({ checking: false })
    }
  },

  async loadNearbyCoupons(spot) {
    this.setData({ couponLoading: true })
    try {
      const data = await get('/coupons/nearby', {
        spotId: spot.id,
        lat: this.data.location.latitude,
        lng: this.data.location.longitude
      }, { silent: true })
      const raw = Array.isArray(data) ? data : (pick(data, ['records', 'list', 'coupons'], []) || [])
      const coupons = (Array.isArray(raw) ? raw : []).slice(0, 3).map(normalizeCoupon).map((c) => Object.assign({}, c, {
        expireText: c.expireTime ? `${fmt.formatDate(c.expireTime)} 前有效` : '领取后 7 天有效',
        valueClass: c.amount > 0 ? '' : 'text-value'
      }))
      this.setData({ nearbyCoupons: coupons, couponLoading: false })
    } catch (e) {
      this.setData({ nearbyCoupons: [], couponLoading: false })
    }
  },

  async claimCoupon(e) {
    const id = e.currentTarget.dataset.id
    const index = Number(e.currentTarget.dataset.index)
    try {
      await post(`/coupons/${id}/claim`, {}, { loading: '领券中' })
      const coupons = this.data.nearbyCoupons.slice()
      coupons[index] = Object.assign({}, coupons[index], { claimed: true })
      this.setData({ nearbyCoupons: coupons })
      wx.showToast({ title: '已收入我的券包', icon: 'none' })
    } catch (err) {
      if (err.code === 401) return
    }
  },

  closeSuccess() {
    this.setData({ showSuccess: false })
  },

  goCoupons() {
    this.setData({ showSuccess: false })
    wx.navigateTo({ url: '/pages/coupons/coupons' })
  },

  goFootprints() {
    wx.navigateTo({ url: '/pages/footprints/footprints' })
  },

  openInMap() {
    const spot = this.data.spots[this.data.selectedIndex]
    if (!spot) return
    wx.openLocation({
      latitude: Number(spot.latitude),
      longitude: Number(spot.longitude),
      name: spot.name,
      address: this.data.routeTitle,
      scale: 18
    })
  },

  retry() {
    this.loadProgress()
    this.locate()
  },

  noop() {}
})
