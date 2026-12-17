const { get, post, uploadFile } = require('../../utils/request')
const { pageData, normalizeRoute } = require('../../utils/adapters')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')
const { requestAuditMessage } = require('../../utils/subscribe')

const SENSITIVE_WORDS = ['赌博', '诈骗', '色情', '暴力', '代开发票', '办证', '加微信', '刷单']

Page({
  data: {
    content: '',
    images: [],
    maxImages: 9,
    routeId: '',
    routeTitle: '',
    selectedCover: '',
    routes: [],
    topic: '',
    topics: [],
    showRoutePicker: false,
    showTopicPicker: false,
    loadingRoutes: true,
    submitting: false,
    sensitiveHit: false,
    sensitiveTip: ''
  },

  onLoad() {
    if (!auth.requireLogin('/pages/community/post')) return
    this.loadRoutes()
    this.loadTopics()
    const draft = wx.getStorageSync('citywalk_post_draft')
    if (draft && draft.content) {
      this.setData({ content: draft.content, topic: draft.topic || '' })
      this.detectSensitive(draft.content)
    }
  },

  onUnload() {
    if (!this.published && this.data.content) {
      wx.setStorageSync('citywalk_post_draft', { content: this.data.content, topic: this.data.topic })
    }
  },

  async loadRoutes() {
    try {
      const data = await get('/routes/hot', { limit: 20 }, { silent: true })
      const routes = pageData(data).records.map(normalizeRoute).map((r) => ({
        id: r.id, title: r.title, city: r.city, cover: r.cover, distanceText: r.distanceText
      }))
      this.setData({ routes, loadingRoutes: false })
    } catch (e) {
      this.setData({
        routes: demo.routes.map((r) => ({ id: r.id, title: r.title, city: r.city, cover: r.cover, distanceText: `${r.distance}km` })),
        loadingRoutes: false
      })
    }
  },

  async loadTopics() {
    try {
      const data = await get('/topics', {}, { silent: true })
      const raw = Array.isArray(data) ? data : ((data && (data.records || data.list)) || [])
      const topics = raw.map((t) => typeof t === 'string' ? t.replace(/#/g, '') : (t.name || t.topic || '').replace(/#/g, '')).filter(Boolean)
      this.setData({ topics: topics.length ? topics : demo.topics.map((t) => t.name) })
    } catch (e) {
      this.setData({ topics: demo.topics.map((t) => t.name) })
    }
  },

  onContentInput(e) {
    const content = e.detail.value
    this.setData({ content })
    this.detectSensitive(content)
  },

  onTopicInput(e) {
    this.setData({ topic: e.detail.value.replace(/#/g, '') })
  },

  pickTopic(e) {
    const topic = e.currentTarget.dataset.topic
    const next = this.data.topic === topic ? '' : topic
    this.setData({ topic: next, showTopicPicker: false })
    const text = String(this.data.content || '') + next
    const hit = SENSITIVE_WORDS.find((word) => text.indexOf(word) > -1)
    this.setData({
      sensitiveHit: !!hit,
      sensitiveTip: hit ? `内容包含「${hit}」等敏感词，发布后将进入人工审核。` : ''
    })
  },

  detectSensitive(content) {
    const text = String(content || '') + this.data.topic
    const hit = SENSITIVE_WORDS.find((word) => text.indexOf(word) > -1)
    this.setData({
      sensitiveHit: !!hit,
      sensitiveTip: hit ? `内容包含「${hit}」等敏感词，发布后将进入人工审核。` : ''
    })
  },

  chooseImages() {
    const remain = this.data.maxImages - this.data.images.length
    if (remain <= 0) {
      wx.showToast({ title: '最多选择 9 张图片', icon: 'none' })
      return
    }
    wx.chooseMedia({
      count: remain,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const files = res.tempFiles || []
        const added = files.map((file) => ({
          localPath: file.tempFilePath,
          url: '',
          uploading: true,
          failed: false
        }))
        const images = this.data.images.concat(added)
        this.setData({ images })
        added.forEach((item, index) => {
          const position = this.data.images.findIndex((img) => img.localPath === item.localPath)
          this.uploadOne(position, item.localPath)
        })
      }
    })
  },

  async uploadOne(index, localPath) {
    try {
      const url = await uploadFile(localPath, { loading: false, silent: true })
      const images = this.data.images.slice()
      if (images[index] && images[index].localPath === localPath) {
        images[index] = Object.assign({}, images[index], { url, uploading: false, failed: false })
        this.setData({ images })
      }
    } catch (e) {
      const images = this.data.images.slice()
      if (images[index] && images[index].localPath === localPath) {
        images[index] = Object.assign({}, images[index], { uploading: false, failed: true })
        this.setData({ images })
      }
      wx.showToast({ title: '有图片上传失败', icon: 'none' })
    }
  },

  retryUpload(e) {
    const index = Number(e.currentTarget.dataset.index)
    const item = this.data.images[index]
    if (!item || !item.localPath) return
    const images = this.data.images.slice()
    images[index] = Object.assign({}, images[index], { uploading: true, failed: false })
    this.setData({ images })
    this.uploadOne(index, item.localPath)
  },

  removeImage(e) {
    const index = Number(e.currentTarget.dataset.index)
    const images = this.data.images.slice()
    images.splice(index, 1)
    this.setData({ images })
  },

  previewImage(e) {
    const index = Number(e.currentTarget.dataset.index)
    const item = this.data.images[index]
    if (!item) return
    const urls = this.data.images.map((img) => img.url || img.localPath).filter(Boolean)
    wx.previewImage({ current: item.url || item.localPath, urls })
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
    this.setData({ routeId: route.id, routeTitle: route.title, selectedCover: route.cover, showRoutePicker: false })
  },

  clearRoute() {
    this.setData({ routeId: '', routeTitle: '', selectedCover: '' })
  },

  openTopicPicker() {
    this.setData({ showTopicPicker: true })
  },

  closeTopicPicker() {
    this.setData({ showTopicPicker: false })
  },

  validate() {
    if (this.data.content.trim().length < 2) {
      wx.showToast({ title: '至少写 2 个字再发布', icon: 'none' })
      return false
    }
    if (this.data.images.some((img) => img.uploading)) {
      wx.showToast({ title: '图片还在上传，请稍候', icon: 'none' })
      return false
    }
    if (this.data.images.some((img) => img.failed)) {
      wx.showToast({ title: '请先重试失败的图片', icon: 'none' })
      return false
    }
    return true
  },

  submit() {
    if (this.data.submitting || !this.validate()) return
    const proceed = () => this.doSubmit()
    if (this.data.sensitiveHit) {
      wx.showModal({
        title: '内容提示',
        content: this.data.sensitiveTip + ' 是否继续发布？',
        confirmText: '继续发布',
        cancelText: '再改改',
        success: (res) => { if (res.confirm) proceed() }
      })
    } else {
      proceed()
    }
  },

  async doSubmit() {
    this.setData({ submitting: true })
    const payload = {
      content: this.data.content.trim(),
      images: this.data.images.map((img) => img.url).filter(Boolean)
    }
    if (this.data.routeId) payload.routeId = this.data.routeId
    if (this.data.topic.trim()) payload.topic = this.data.topic.trim().replace(/#/g, '')
    try {
      await requestAuditMessage()
      const data = await post('/posts', payload, { loading: '正在发布' })
      this.published = true
      wx.removeStorageSync('citywalk_post_draft')
      const status = data && (data.status || data.auditStatus)
      if (status && String(status).toUpperCase() === 'PENDING') {
        wx.showModal({
          title: '已提交审核',
          content: '内容包含需要人工确认的信息，审核通过后会出现在社区。',
          showCancel: false,
          success: () => wx.navigateBack()
        })
      } else if (data && data.sensitive) {
        wx.showModal({
          title: '已提交审核',
          content: '系统检测到需要复核的内容，发布后将由运营审核。',
          showCancel: false,
          success: () => wx.navigateBack()
        })
      } else {
        wx.showToast({ title: '发布成功', icon: 'success' })
        setTimeout(() => wx.navigateBack(), 500)
      }
    } catch (e) {
      if (e.code === 401) return
      const message = e.message || '发布失败，请检查网络后重试'
      const likelySensitive = /敏感|审核|违规|内容/.test(message)
      wx.showModal({
        title: likelySensitive ? '内容需要调整' : '发布没有完成',
        content: message,
        showCancel: false
      })
    } finally {
      this.setData({ submitting: false })
    }
  },

  noop() {}
})
