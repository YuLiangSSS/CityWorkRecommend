const { get, put } = require('../../utils/request')
const { INTEREST_FALLBACK, STORAGE_KEYS } = require('../../utils/config')
const auth = require('../../utils/auth')

Page({
  data: {
    interests: [],
    selected: [],
    selectedNames: [],
    loading: true,
    submitting: false,
    offline: false,
    maxCount: 6
  },

  onLoad() {
    if (!auth.requireLogin('/pages/onboarding/onboarding')) return
    this.loadInterests().then(() => this.preselectInterests())
  },

  async preselectInterests() {
    let selected = []
    try {
      const data = await get('/users/me/interests', {}, { silent: true })
      selected = Array.isArray(data) ? data : ((data && (data.interests || data.tags)) || [])
    } catch (e) {
      const user = auth.getUser() || {}
      selected = user.interests || []
    }
    selected = (Array.isArray(selected) ? selected : []).map((item) => typeof item === 'string' ? item : (item.name || item.tag)).filter(Boolean)
    if (!selected.length) return
    const interests = this.data.interests.map((item) => Object.assign({}, item, { active: selected.indexOf(item.name) > -1 }))
    this.setData({ selected, selectedNames: selected, interests })
  },

  async loadInterests() {
    this.setData({ loading: true })
    try {
      const data = await get('/meta/interests', {}, { silent: true })
      const raw = Array.isArray(data) ? data : ((data && (data.records || data.list || data.interests)) || [])
      const interests = raw.map((item, index) => {
        if (typeof item === 'string') {
          const fb = INTEREST_FALLBACK[index] || {}
          return { id: item, name: item, icon: fb.icon || '✳', color: fb.color || '#E7DCC7' }
        }
        return {
          id: item.id || item.code || item.name || index,
          name: item.name || item.label || item.title || `标签${index + 1}`,
          icon: item.icon || (INTEREST_FALLBACK[index] && INTEREST_FALLBACK[index].icon) || '✳',
          color: item.color || (INTEREST_FALLBACK[index] && INTEREST_FALLBACK[index].color) || '#E7DCC7'
        }
      })
      const list = (interests.length ? interests : INTEREST_FALLBACK).map((item) => Object.assign({}, item, { active: false }))
      this.setData({ interests: list, loading: false, offline: false })
    } catch (e) {
      const list = INTEREST_FALLBACK.map((item) => Object.assign({}, item, { active: false }))
      this.setData({ interests: list, loading: false, offline: true })
    }
  },

  toggleInterest(e) {
    const name = e.currentTarget.dataset.name
    const selected = this.data.selected.slice()
    const index = selected.indexOf(name)
    if (index > -1) {
      selected.splice(index, 1)
    } else {
      if (selected.length >= this.data.maxCount) {
        wx.showToast({ title: `最多选择 ${this.data.maxCount} 个兴趣`, icon: 'none' })
        return
      }
      selected.push(name)
    }
    const interests = this.data.interests.map((item) => Object.assign({}, item, { active: selected.indexOf(item.name) > -1 }))
    this.setData({ selected, selectedNames: selected, interests })
  },

  async finish() {
    if (this.data.submitting) return
    if (!this.data.selected.length) {
      wx.showToast({ title: '至少选择一个兴趣标签', icon: 'none' })
      return
    }
    this.setData({ submitting: true })
    try {
      await put('/users/me/interests', { tags: this.data.selected }, { loading: '保存画像' })
      this.completeOnboarding(true)
    } catch (e) {
      wx.showModal({
        title: '保存稍后再试',
        content: '本地服务未连接，可先用当前选择进入体验，连接后可在「我的 - 兴趣标签」重新保存。',
        confirmText: '继续体验',
        cancelText: '再试一次',
        success: (res) => {
          if (res.confirm) {
            this.saveLocalProfile()
            this.completeOnboarding(false)
          }
        }
      })
    } finally {
      this.setData({ submitting: false })
    }
  },

  skip() {
    wx.showModal({
      title: '稍后再选',
      content: '兴趣标签会影响「猜你喜欢」的推荐理由，之后可以在个人主页补充。',
      confirmText: '先逛逛',
      cancelText: '去选择',
      success: (res) => {
        if (res.confirm) {
          this.completeOnboarding(false)
        }
      }
    })
  },

  saveLocalProfile() {
    const user = auth.getUser() || {}
    user.interests = this.data.selected
    auth.setUser(user)
    const app = getApp()
    app.globalData.userInfo = user
  },

  completeOnboarding(synced) {
    wx.setStorageSync(STORAGE_KEYS.ONBOARDED, true)
    if (synced) this.saveLocalProfile()
    wx.showToast({ title: '画像已准备好', icon: 'none' })
    setTimeout(() => {
      wx.switchTab({ url: '/pages/index/index' })
    }, 280)
  }
})
