const { get, post, uploadFile } = require('../../utils/request')
const auth = require('../../utils/auth')

const DIFFICULTY_OPTIONS = ['轻松', '适中', '进阶']
const enumEmptySpot = () => ({ name: '', address: '', lat: '', lng: '', description: '' })
const emptyForm = () => ({ title: '', subtitle: '', city: '', description: '', difficulty: '轻松', distanceKm: '', durationMin: '90', calories: '200', tags: '', coverUrl: '', spots: [enumEmptySpot(), enumEmptySpot()] })

Page({
  data: {
    loading: true,
    saving: false,
    uploadingCover: false,
    quota: { isVip: false, monthlyQuota: 3, used: 0, remaining: 0 },
    submissions: [],
    difficultyOptions: DIFFICULTY_OPTIONS,
    difficultyIndex: 0,
    form: emptyForm()
  },

  onLoad() {
    if (!auth.requireLogin('/pages/routes/custom')) return
    this.loadAll()
  },

  onPullDownRefresh() {
    this.loadAll().finally(() => wx.stopPullDownRefresh())
  },

  async loadAll() {
    this.setData({ loading: true })
    try {
      const [quota, mine] = await Promise.all([
        get('/custom-routes/quota', {}, { silent: true }),
        get('/custom-routes/mine', {}, { silent: true })
      ])
      this.setData({
        quota: quota || this.data.quota,
        submissions: (mine || []).map((item) => Object.assign({}, item, {
          statusText: { PENDING: '待审核', PUBLISHED: '已通过', REJECTED: '已驳回', OFFLINE: '已下架' }[item.status] || item.status
        })),
        loading: false
      })
    } catch (e) {
      if (e.code === 401) return
      this.setData({ loading: false })
    }
  },

  onFieldInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`form.${field}`]: e.detail.value })
  },

  onSpotField(e) {
    const index = Number(e.currentTarget.dataset.index)
    const field = e.currentTarget.dataset.field
    this.setData({ [`form.spots[${index}].${field}`]: e.detail.value })
  },

  onDifficultyChange(e) {
    const index = Number(e.detail.value)
    this.setData({ difficultyIndex: index, 'form.difficulty': DIFFICULTY_OPTIONS[index] })
  },

  addSpot() {
    const spots = this.data.form.spots.concat([enumEmptySpot()])
    this.setData({ 'form.spots': spots })
  },

  removeSpot(e) {
    const index = Number(e.currentTarget.dataset.index)
    if (this.data.form.spots.length <= 2) {
      wx.showToast({ title: '至少保留 2 个打卡点', icon: 'none' })
      return
    }
    const spots = this.data.form.spots.slice()
    spots.splice(index, 1)
    this.setData({ 'form.spots': spots })
  },

  chooseSpotLocation(e) {
    const index = Number(e.currentTarget.dataset.index)
    wx.chooseLocation({
      success: (res) => {
        const before = this.data.form.spots[index] || {}
        this.setData({
          [`form.spots[${index}].name`]: before.name || res.name || '',
          [`form.spots[${index}].address`]: res.address || '',
          [`form.spots[${index}].lat`]: Number(res.latitude).toFixed(6),
          [`form.spots[${index}].lng`]: Number(res.longitude).toFixed(6)
        })
      },
      fail: () => {
        wx.showToast({ title: '请允许使用位置，在地图上选择打卡点', icon: 'none' })
      }
    })
  },

  chooseCover() {
    if (this.data.uploadingCover) return
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: async (res) => {
        const file = res.tempFiles && res.tempFiles[0]
        if (!file) return
        this.setData({ uploadingCover: true })
        try {
          const url = await uploadFile(file.tempFilePath)
          this.setData({ 'form.coverUrl': url })
        } catch (err) {} finally {
          this.setData({ uploadingCover: false })
        }
      }
    })
  },

  async submitRoute() {
    if (this.data.saving) return
    const f = this.data.form
    if (f.title.trim().length < 2) return wx.showToast({ title: '请填写路线标题', icon: 'none' })
    if (!f.city.trim()) return wx.showToast({ title: '请填写城市', icon: 'none' })
    if (f.description.trim().length < 10) return wx.showToast({ title: '请填写不少于 10 字的路线介绍', icon: 'none' })
    if (f.spots.length < 2 || f.spots.some((s) => !s.name || s.lat === '' || s.lng === '')) return wx.showToast({ title: '请至少用地图选择 2 个打卡点', icon: 'none' })
    this.setData({ saving: true })
    try {
      const payload = Object.assign({}, f, {
        distanceKm: f.distanceKm ? Number(f.distanceKm) : undefined,
        durationMin: Number(f.durationMin) || 90,
        calories: Number(f.calories) || 200,
        spots: f.spots.map((s) => Object.assign({}, s, { lat: Number(s.lat), lng: Number(s.lng) }))
      })
      const res = await post('/custom-routes', payload, { loading: '提交中' })
      if (res.status === 'REJECTED') {
        wx.showModal({ title: '系统自动审核未通过', content: `${res.auditReason || '路线不合理'}。本次次数已自动返还。`, showCancel: false })
      } else {
        wx.showModal({ title: '已提交', content: res.message || '自定义路线已提交，等待管理员复核。', showCancel: false })
        this.setData({ form: emptyForm(), difficultyIndex: 0 })
      }
      this.loadAll()
    } catch (e) {
      if (e.code !== 401) wx.showModal({ title: '提交没有完成', content: e.message || '请稍后再试', showCancel: false })
    } finally {
      this.setData({ saving: false })
    }
  },

  goMembership() {
    wx.navigateTo({ url: '/pages/membership/membership' })
  },

  retry() {
    this.loadAll()
  }
})
