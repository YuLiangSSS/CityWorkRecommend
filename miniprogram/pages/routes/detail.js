const { get, post, del } = require('../../utils/request')
const { normalizeRoute, normalizeSpot, pick } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')

const REPORT_REASONS = ['色情低俗', '辱骂攻击', '虚假信息', '广告营销', '侵犯隐私', '其他']

Page({
  data: {
    id: '',
    route: null,
    loading: true,
    offline: false,
    errorMessage: '',
    markers: [],
    polyline: [],
    mapLat: 30.255,
    mapLng: 120.144,
    mapScale: 13,
    favorite: false,
    favoriteBusy: false,
    checkedCount: 0,
    totalSpots: 0,
    progressPercent: 0,
    checkinText: '还未开始打卡',
    showPoster: false,
    posterFallback: false,
    posterSaving: false,
    posterData: {},
    showReport: false,
    reportReasons: REPORT_REASONS,
    reportReason: '',
    reportDetail: '',
    reportBusy: false
  },

  onLoad(options) {
    if (!auth.requireLogin('/pages/routes/detail')) return
    const id = options && options.id ? options.id : ''
    if (!id) {
      this.setData({ loading: false, errorMessage: '缺少路线编号' })
      return
    }
    this.setData({ id })
    this.loadDetail()
  },

  onPullDownRefresh() {
    this.loadDetail().finally(() => wx.stopPullDownRefresh())
  },

  onPageScroll(e) {
    // 海报弹层打开时锁住页面滚动：背景页一动，固定遮罩内的海报看起来就会“跟着跑”。
    if (this.data.showPoster && typeof this._posterScrollTop === 'number' && Math.abs(e.scrollTop - this._posterScrollTop) > 1) {
      wx.pageScrollTo({ scrollTop: this._posterScrollTop, duration: 0 })
    }
  },

  async loadDetail() {
    this.setData({ loading: true })
    const loc = getApp().getLocation ? getApp().getLocation() : null
    const params = loc ? { lat: loc.latitude, lng: loc.longitude } : {}
    try {
      const data = await get(`/routes/${this.data.id}`, params, { silent: true })
      const route = normalizeRoute(data)
      this.applyRoute(route, false)
      this.loadCheckinState(route)
      this.loadPosterData(route)
      post(`/routes/${this.data.id}/view`, {}, { silent: true }).catch(() => {})
    } catch (e) {
      if (e.code === 401) return
      const fallbackRaw = demo.routes.find((r) => String(r.id) === String(this.data.id)) || demo.routes[0]
      const route = normalizeRoute(fallbackRaw)
      this.applyRoute(route, true)
      this.loadCheckinState(route, true)
    }
  },

  applyRoute(route, offline) {
    const mapData = this.buildMapData(route, this.data.checkedSpots || [])
    this.setData({
      route: Object.assign({}, route, {
        tagLine: (route.tags || []).join(' / '),
        spotCount: route.spots.length
      }),
      favorite: route.favorite,
      mapLat: mapData.lat,
      mapLng: mapData.lng,
      markers: mapData.markers,
      polyline: mapData.polyline,
      totalSpots: route.spots.length,
      loading: false,
      offline,
      errorMessage: offline ? '本地服务未连接，当前展示路线样张' : ''
    })
    if (route.title) wx.setNavigationBarTitle({ title: route.title })
  },

  async loadCheckinState(route, offline) {
    if (offline) {
      if (String(this.data.id) === '1') {
        this.applyCheckinProgress(demo.checkinProgress.spots || [], demo.checkinProgress)
      } else {
        this.applyCheckinProgress([], {})
      }
      return
    }
    try {
      const data = await get(`/checkins/route/${this.data.id}/progress`, {}, { silent: true })
      const spotsRaw = pick(data, ['spots', 'spotProgress', 'progressList', 'waypoints'], [])
      this.applyCheckinProgress(Array.isArray(spotsRaw) ? spotsRaw : [], data)
    } catch (e) {
      this.applyCheckinProgress([], {})
    }
  },

  applyCheckinProgress(spotsRaw, summary) {
    const route = this.data.route
    if (!route) return
    const progressSpots = spotsRaw.map((spot, index) => normalizeSpot(Object.assign({}, spot, {
      id: spot.id || spot.spotId || index + 1
    }), index))
    const routeSpots = route.spots.length ? route.spots : progressSpots
    const merged = routeSpots.map((spot, index) => {
      const progress = progressSpots.find((p) => String(p.id) === String(spot.id)) || progressSpots[index] || {}
      return Object.assign({}, spot, {
        checked: !!(spot.checked || progress.checked),
        checkinTime: progress.checkinTime || spot.checkinTime || ''
      })
    })
    let checkedCount = Number(pick(summary, ['checkedCount', 'completedCount', 'checked'], -1))
    if (isNaN(checkedCount) || checkedCount < 0) checkedCount = merged.filter((s) => s.checked).length
    const total = Number(pick(summary, ['total', 'totalCount', 'totalSpots'], merged.length)) || merged.length
    const percent = total ? Math.min(100, Math.round(checkedCount / total * 100)) : 0
    const mapData = this.buildMapData(route, merged)
    this.setData({
      route: Object.assign({}, route, { spots: merged }),
      checkedSpots: merged,
      checkedCount,
      totalSpots: total,
      progressPercent: percent,
      checkinText: percent >= 100 ? '已完成全部打卡' : (checkedCount ? `已打卡 ${checkedCount}/${total} 个途经点` : '还未开始打卡'),
      markers: mapData.markers,
      polyline: mapData.polyline
    })
  },

  buildMapData(route, spotsInput) {
    const spots = spotsInput && spotsInput.length ? spotsInput : route.spots
    const points = spots.filter((s) => s.latitude && s.longitude).map((s) => ({ latitude: s.latitude, longitude: s.longitude }))
    const markers = spots.map((spot, index) => {
      const isStart = index === 0
      const icon = spot.checked ? '/assets/images/marker-done.png' : (isStart ? '/assets/images/marker-start.png' : '/assets/images/marker-spot.png')
      return {
        id: index + 1,
        latitude: spot.latitude,
        longitude: spot.longitude,
        iconPath: icon,
        width: 30,
        height: 38,
        callout: {
          content: spot.name,
          color: '#22342C',
          fontSize: 12,
          borderRadius: 6,
          padding: 6,
          bgColor: '#FFFDF7',
          display: 'ALWAYS'
        }
      }
    }).filter((m) => m.latitude && m.longitude)
    return {
      lat: route.centerLat || (points[0] && points[0].latitude) || 30.255,
      lng: route.centerLng || (points[0] && points[0].longitude) || 120.144,
      markers,
      polyline: points.length > 1 ? [{
        points,
        color: '#1F4E3DCC',
        width: 5,
        arrowLine: true,
        borderColor: '#F7F3E8',
        borderWidth: 1
      }] : []
    }
  },

  async loadPosterData(route) {
    try {
      const data = await get(`/routes/${route.id}/share-poster`, {}, { silent: true })
      this.setData({ posterData: data || {} })
    } catch (e) {
      this.setData({ posterData: {} })
    }
  },

  toggleFavorite() {
    if (this.data.favoriteBusy || !this.data.route) return
    const next = !this.data.favorite
    this.setData({ favoriteBusy: true })
    const request = next ? post : del
    request(`/routes/${this.data.id}/favorite`, {}, { silent: true }).then((data) => {
      const favorite = data && (data.favorite !== undefined ? data.favorite : data.favorited)
      this.setData({ favorite: favorite !== undefined ? !!favorite : next, favoriteBusy: false })
      wx.showToast({ title: next ? '已收进路线夹' : '已取消收藏', icon: 'none' })
    }).catch((err) => {
      this.setData({ favoriteBusy: false })
      if (err.code === 'NETWORK_ERROR') {
        this.setData({ favorite: next })
        wx.showToast({ title: next ? '本地样张已收藏（未同步）' : '已取消本地收藏', icon: 'none' })
      }
    })
  },

  openNavigation() {
    const route = this.data.route
    if (!route) return
    const spot = route.spots && route.spots[0]
    const lat = (spot && spot.latitude) || route.centerLat
    const lng = (spot && spot.longitude) || route.centerLng
    if (!lat || !lng) {
      wx.showToast({ title: '这条路线暂缺坐标', icon: 'none' })
      return
    }
    wx.openLocation({
      latitude: Number(lat),
      longitude: Number(lng),
      name: route.title,
      address: `${route.city}${route.district ? ' · ' + route.district : ''}`,
      scale: 16,
      fail: (err) => {
        if (err && err.errMsg && err.errMsg.indexOf('cancel') === -1) {
          wx.showToast({ title: '导航打开失败', icon: 'none' })
        }
      }
    })
  },

  goCheckin() {
    const route = this.data.route
    wx.navigateTo({ url: `/pages/checkin/checkin?routeId=${route.id}&title=${encodeURIComponent(route.title)}` })
  },

  createTeam() {
    const route = this.data.route
    wx.navigateTo({ url: `/pages/teams/create?routeId=${route.id}&routeTitle=${encodeURIComponent(route.title)}` })
  },

  previewSpot(e) {
    const index = Number(e.currentTarget.dataset.index)
    const spot = this.data.route.spots[index]
    if (!spot) return
    wx.openLocation({
      latitude: Number(spot.latitude),
      longitude: Number(spot.longitude),
      name: spot.name,
      address: spot.description || this.data.route.city,
      scale: 17
    })
  },

  openPoster() {
    const query = wx.createSelectorQuery()
    query.selectViewport().scrollOffset((res) => { this._posterScrollTop = res.scrollTop || 0 })
    query.exec()
    this.setData({ showPoster: true, posterFallback: false })
    setTimeout(() => this.drawPoster(), 120)
  },

  closePoster() {
    this._posterScrollTop = null
    this.setData({ showPoster: false })
  },

  drawPoster() {
    const route = this.data.route
    if (!route) return
    const query = wx.createSelectorQuery()
    query.select('#posterCanvas').fields({ node: true, size: true }).exec((res) => {
      if (!res || !res[0] || !res[0].node) {
        this.setData({ posterFallback: true })
        return
      }
      try {
        const canvas = res[0].node
        const ctx = canvas.getContext('2d')
        const info = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
        const dpr = info.pixelRatio || 2
        const W = 750
        const H = 1064
        canvas.width = W * dpr
        canvas.height = H * dpr
        ctx.scale(dpr, dpr)
        const C = {
          cream: '#F7F3E8',
          forest: '#1F4E3D',
          terra: '#E66A3C',
          gold: '#E4B84C',
          ink: '#22342C'
        }
        ctx.fillStyle = C.cream
        ctx.fillRect(0, 0, W, H)
        ctx.strokeStyle = C.forest
        ctx.lineWidth = 3
        ctx.strokeRect(34, 34, W - 68, H - 68)
        ctx.fillStyle = C.terra
        ctx.beginPath()
        ctx.arc(620, 180, 122, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(31,78,61,.12)'
        ctx.beginPath()
        ctx.moveTo(0, 590)
        ctx.lineTo(190, 420)
        ctx.lineTo(355, 590)
        ctx.lineTo(515, 450)
        ctx.lineTo(750, 620)
        ctx.lineTo(750, 760)
        ctx.lineTo(0, 760)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = C.forest
        ctx.fillRect(0, 690, W, 170)
        for (let i = 0; i < 9; i += 1) {
          const bw = 42 + (i % 3) * 18
          const bh = 54 + (i % 4) * 22
          ctx.fillStyle = i % 2 ? '#2E5A48' : '#183F31'
          ctx.fillRect(58 + i * 74, 690 - bh, bw, bh)
        }
        ctx.fillStyle = C.forest
        ctx.font = 'bold 20px "Songti SC", serif'
        ctx.fillText('XIANGYOU CITYWALK / ROUTE POSTER', 68, 92)
        ctx.strokeStyle = C.terra
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.moveTo(68, 112)
        ctx.lineTo(210, 112)
        ctx.stroke()
        ctx.fillStyle = C.cream
        ctx.font = 'bold 18px "Songti SC", serif'
        ctx.fillText(`${route.city} · CITYWALK`, 72, 240)
        ctx.font = 'bold 72px "Songti SC", "Microsoft YaHei", serif'
        const titleLines = this.wrapCanvasText(ctx, route.title, 540, 72)
        titleLines.forEach((line, i) => ctx.fillText(line, 68, 320 + i * 88))
        ctx.fillStyle = 'rgba(247,243,232,.86)'
        ctx.font = '22px "Songti SC", serif'
        const subLines = this.wrapCanvasText(ctx, route.subtitle || route.description, 520, 22).slice(0, 2)
        subLines.forEach((line, i) => ctx.fillText(line, 70, 460 + i * 36))
        ctx.fillStyle = C.cream
        ctx.font = 'bold 26px "Songti SC", serif'
        const stats = `${route.distanceText}   ·   ${route.durationText}   ·   ${route.caloriesText}`
        ctx.fillText(stats, 70, 585)
        ctx.fillStyle = C.cream
        ctx.font = 'bold 44px "Songti SC", serif'
        ctx.fillText('沿 途 停 留', 70, 940)
        ctx.font = '22px "Songti SC", serif'
        const spotNames = (route.spots || []).slice(0, 4).map((s) => s.name).join(' · ')
        ctx.fillText(spotNames, 70, 982)
        ctx.strokeStyle = 'rgba(247,243,232,.45)'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(70, 1000)
        ctx.lineTo(600, 1000)
        ctx.stroke()
        ctx.fillStyle = C.cream
        ctx.font = '16px "Songti SC", serif'
        ctx.fillText('扫码打开小程序 · 一起慢慢走', 70, 1032)
        // 小程序码占位
        ctx.fillStyle = C.cream
        ctx.fillRect(584, 892, 102, 102)
        ctx.fillStyle = C.forest
        for (let r = 0; r < 5; r += 1) {
          for (let c = 0; c < 5; c += 1) {
            if ((r + c) % 3 !== 0) ctx.fillRect(594 + c * 16, 902 + r * 16, 11, 11)
          }
        }
        this.posterCanvas = canvas
      } catch (e) {
        this.setData({ posterFallback: true })
      }
    })
  },

  wrapCanvasText(ctx, text, maxWidth, fontSize) {
    const str = String(text || '')
    const lines = []
    let current = ''
    for (let i = 0; i < str.length; i += 1) {
      const test = current + str[i]
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current)
        current = str[i]
      } else {
        current = test
      }
    }
    if (current) lines.push(current)
    return lines
  },

  savePoster() {
    if (this.data.posterSaving || !this.posterCanvas) {
      if (!this.posterCanvas) this.setData({ posterFallback: true })
      return
    }
    this.setData({ posterSaving: true })
    wx.canvasToTempFilePath({
      canvas: this.posterCanvas,
      x: 0,
      y: 0,
      width: 750,
      height: 1064,
      destWidth: 750,
      destHeight: 1064,
      fileType: 'jpg',
      quality: 0.92,
      success: (res) => {
        wx.saveImageToPhotosAlbum({
          filePath: res.tempFilePath,
          success: () => wx.showToast({ title: '海报已保存到相册', icon: 'none' }),
          fail: (err) => {
            if (err && err.errMsg && err.errMsg.indexOf('auth') > -1) {
              wx.showModal({
                title: '需要相册权限',
                content: '请在设置中允许保存图片到相册。',
                confirmText: '去设置',
                success: (r) => {
                  if (r.confirm) wx.openSetting()
                }
              })
            } else if (!(err && err.errMsg && err.errMsg.indexOf('cancel') > -1)) {
              wx.showToast({ title: '保存失败，请重试', icon: 'none' })
            }
          },
          complete: () => this.setData({ posterSaving: false })
        })
      },
      fail: () => {
        this.setData({ posterSaving: false, posterFallback: true })
      }
    })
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
    if (this.data.reportBusy) return
    this.setData({ reportBusy: true })
    try {
      await post('/reports', {
        targetType: 'ROUTE',
        targetId: this.data.id,
        reason: this.data.reportReason,
        detail: this.data.reportDetail.trim()
      }, { loading: '提交举报' })
      this.setData({ showReport: false })
      wx.showToast({ title: '举报已提交，平台将先进行自动审核', icon: 'none' })
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ reportBusy: false })
    }
  },

  retry() {
    this.loadDetail()
  },

  noop() {},

  onShareAppMessage() {
    const route = this.data.route
    return {
      title: route ? `${route.title} · 巷游 CityWalk` : '巷游 CityWalk',
      path: `/pages/routes/detail?id=${this.data.id}`,
      imageUrl: route ? route.cover : '/assets/images/hero-home.jpg'
    }
  }
})
