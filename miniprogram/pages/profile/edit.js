const { get, put, post, uploadFile } = require('../../utils/request')
const { INTEREST_FALLBACK, STORAGE_KEYS } = require('../../utils/config')
const { normalizeUser } = require('../../utils/adapters')
const auth = require('../../utils/auth')
const fmt = require('../../utils/format')

const CITIES = ['杭州', '上海', '苏州', '南京', '成都', '广州', '深圳', '北京']
const SECTIONS = [
  { key: 'profile', label: '个人资料' },
  { key: 'interests', label: '兴趣标签' },
  { key: 'security', label: '账号认证' }
]

Page({
  data: {
    sections: SECTIONS,
    activeSection: 'profile',
    user: {},
    nickname: '',
    city: '杭州',
    cities: CITIES,
    cityIndex: 0,
    bio: '',
    avatarTemp: '',
    avatarUploading: false,
    profileSaving: false,
    interests: [],
    selectedInterests: [],
    interestsSaving: false,
    phone: '',
    code: '',
    bindSaving: false,
    phoneSending: false,
    verifySending: false,
    realName: '',
    idCard: '',
    verifyPhone: '',
    verifyCode: '',
    verifySaving: false,
    isRealName: false,
    phoneMasked: '',
    countdown: 0
  },

  onLoad(options) {
    if (!auth.requireLogin('/pages/profile/edit')) return
    const section = options && options.section ? options.section : 'profile'
    const initial = auth.getUser() || {}
    this.applyUser(initial)
    this.setData({ activeSection: ['profile', 'interests', 'security'].indexOf(section) > -1 ? section : 'profile' })
    this.loadMe()
    this.loadInterests()
  },

  onUnload() {
    if (this.countdownTimer) clearInterval(this.countdownTimer)
  },

  applyUser(user) {
    const u = user || {}
    const normalized = normalizeUser(u)
    const cityIndex = Math.max(0, this.data.cities.indexOf(normalized.city || '杭州'))
    const phone = normalized.phone || u.phone || ''
    this.setData({
      user: Object.assign({}, u, normalized),
      nickname: normalized.nickname || '',
      city: normalized.city || '杭州',
      cityIndex,
      bio: normalized.bio || '',
      isRealName: normalized.isRealName,
      phoneMasked: normalized.phoneMasked || fmt.maskPhone(phone),
      phone: phone || '',
      verifyPhone: phone || '',
      avatarTemp: normalized.avatar || fmt.avatarFallback()
    })
  },

  async loadMe() {
    try {
      const user = await get('/auth/me', {}, { silent: true })
      if (user) {
        auth.setUser(user)
        const app = getApp()
        app.globalData.userInfo = user
        this.applyUser(user)
      }
    } catch (e) {}
  },

  async loadInterests() {
    let options = INTEREST_FALLBACK
    try {
      const data = await get('/meta/interests', {}, { silent: true })
      const raw = Array.isArray(data) ? data : ((data && (data.records || data.list)) || [])
      if (raw.length) {
        options = raw.map((i, index) => {
          if (typeof i === 'string') return { id: index, name: i, icon: '✳', color: '#E6DCC8' }
          return { id: i.id || index, name: i.name || i.label, icon: i.icon || '✳', color: i.color || '#E6DCC8' }
        })
      }
    } catch (e) {}
    let selected = []
    try {
      const data = await get('/users/me/interests', {}, { silent: true })
      const raw = Array.isArray(data) ? data : ((data && (data.interests || data.tags || data.records)) || [])
      selected = (Array.isArray(raw) ? raw : []).map((i) => typeof i === 'string' ? i : (i.name || i.label)).filter(Boolean)
    } catch (e) {
      selected = (this.data.user.interests || []).map((i) => typeof i === 'string' ? i : i.name).filter(Boolean)
    }
    this.setData({
      interests: options.map((i) => Object.assign({}, i, { active: selected.indexOf(i.name) > -1 })),
      selectedInterests: selected
    })
  },

  switchSection(e) {
    this.setData({ activeSection: e.currentTarget.dataset.section })
  },

  onAvatarChoose(e) {
    const temp = e.detail && e.detail.avatarUrl
    if (!temp) return
    this.setData({ avatarTemp: temp, avatarUploading: true })
    uploadFile(temp, { loading: false }).then((url) => {
      const user = Object.assign({}, this.data.user, { avatar: url })
      this.setData({ user, avatarTemp: url, avatarUploading: false })
      auth.setUser(user)
      wx.showToast({ title: '头像已上传', icon: 'none' })
    }).catch(() => {
      this.setData({ avatarTemp: this.data.user.avatar || '', avatarUploading: false })
    })
  },

  onNicknameInput(e) {
    this.setData({ nickname: e.detail.value })
  },

  onBioInput(e) {
    this.setData({ bio: e.detail.value })
  },

  onCityChange(e) {
    const index = Number(e.detail.value)
    this.setData({ cityIndex: index, city: this.data.cities[index] })
  },

  async saveProfile() {
    if (this.data.profileSaving) return
    if (!this.data.nickname.trim()) {
      wx.showToast({ title: '请填写昵称', icon: 'none' })
      return
    }
    if (this.data.avatarUploading) {
      wx.showToast({ title: '头像还在上传', icon: 'none' })
      return
    }
    this.setData({ profileSaving: true })
    try {
      const data = await put('/users/me', {
        nickname: this.data.nickname.trim(),
        avatar: this.data.user.avatar || '',
        city: this.data.city,
        bio: this.data.bio.trim()
      }, { loading: '保存资料' })
      const updated = Object.assign({}, this.data.user, {
        nickname: this.data.nickname.trim(),
        city: this.data.city,
        bio: this.data.bio.trim()
      }, data && typeof data === 'object' ? data : {})
      auth.setUser(updated)
      getApp().globalData.userInfo = updated
      wx.showToast({ title: '资料已更新', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 500)
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ profileSaving: false })
    }
  },

  toggleInterest(e) {
    const name = e.currentTarget.dataset.name
    const selected = this.data.selectedInterests.slice()
    const index = selected.indexOf(name)
    if (index > -1) selected.splice(index, 1)
    else {
      if (selected.length >= 6) {
        wx.showToast({ title: '最多选择 6 个兴趣', icon: 'none' })
        return
      }
      selected.push(name)
    }
    const interests = this.data.interests.map((i) => Object.assign({}, i, { active: selected.indexOf(i.name) > -1 }))
    this.setData({ selectedInterests: selected, interests })
  },

  async saveInterests() {
    if (this.data.interestsSaving) return
    if (!this.data.selectedInterests.length) {
      wx.showToast({ title: '至少选择一个兴趣', icon: 'none' })
      return
    }
    this.setData({ interestsSaving: true })
    try {
      await put('/users/me/interests', { tags: this.data.selectedInterests }, { loading: '保存兴趣' })
      const user = Object.assign({}, this.data.user, { interests: this.data.selectedInterests })
      auth.setUser(user)
      getApp().globalData.userInfo = user
      wx.setStorageSync(STORAGE_KEYS.ONBOARDED, true)
      wx.showToast({ title: '兴趣标签已更新', icon: 'success' })
      setTimeout(() => wx.navigateBack(), 500)
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ interestsSaving: false })
    }
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value })
  },

  onCodeInput(e) {
    this.setData({ code: e.detail.value })
  },

  async sendPhoneCode() {
    if (this.data.phoneSending) return
    if (!/^1[3-9]\d{9}$/.test(this.data.phone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    this.setData({ phoneSending: true })
    try {
      await post('/users/me/sms-code', { phone: this.data.phone }, { loading: '发送中' })
      wx.showToast({ title: '验证码已发送', icon: 'success' })
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ phoneSending: false })
    }
  },

  async bindPhone() {
    if (this.data.bindSaving) return
    if (!/^1\d{10}$/.test(this.data.phone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    if (!/^\d{6}$/.test(this.data.code)) {
      wx.showToast({ title: '请输入 6 位验证码', icon: 'none' })
      return
    }
    this.setData({ bindSaving: true })
    try {
      await post('/users/me/bind-phone', { phone: this.data.phone, code: this.data.code }, { loading: '绑定中' })
      const user = Object.assign({}, this.data.user, { phone: this.data.phone, phoneMasked: fmt.maskPhone(this.data.phone) })
      auth.setUser(user)
      getApp().globalData.userInfo = user
      this.setData({ user, phoneMasked: user.phoneMasked, code: '' })
      wx.showToast({ title: '手机号已绑定', icon: 'success' })
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ bindSaving: false })
    }
  },

  onRealNameInput(e) {
    this.setData({ realName: e.detail.value })
  },

  onIdCardInput(e) {
    this.setData({ idCard: e.detail.value.toUpperCase() })
  },

  onVerifyPhoneInput(e) {
    this.setData({ verifyPhone: e.detail.value })
  },

  onVerifyCodeInput(e) {
    this.setData({ verifyCode: e.detail.value })
  },

  async sendVerifyCode() {
    if (this.data.verifySending) return
    if (!/^1[3-9]\d{9}$/.test(this.data.verifyPhone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    this.setData({ verifySending: true })
    try {
      await post('/users/me/sms-code', { phone: this.data.verifyPhone }, { loading: '发送中' })
      wx.showToast({ title: '验证码已发送', icon: 'success' })
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ verifySending: false })
    }
  },

  async submitVerify() {
    if (this.data.verifySaving) return
    if (!this.data.realName.trim()) {
      wx.showToast({ title: '请输入真实姓名', icon: 'none' })
      return
    }
    if (!/^\d{17}[\dX]$/.test(this.data.idCard)) {
      wx.showToast({ title: '请输入正确的 18 位身份证号', icon: 'none' })
      return
    }
    if (!/^1\d{10}$/.test(this.data.verifyPhone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none' })
      return
    }
    if (!/^\d{6}$/.test(this.data.verifyCode)) {
      wx.showToast({ title: '请输入 6 位验证码', icon: 'none' })
      return
    }
    this.setData({ verifySaving: true })
    try {
      await post('/users/me/verify', {
        realName: this.data.realName.trim(),
        idCard: this.data.idCard,
        phone: this.data.verifyPhone,
        code: this.data.verifyCode
      }, { loading: '实名认证中' })
      const user = Object.assign({}, this.data.user, { isRealName: true })
      auth.setUser(user)
      getApp().globalData.userInfo = user
      this.setData({ user, isRealName: true, verifyCode: '' })
      wx.showToast({ title: '实名认证成功', icon: 'success' })
    } catch (e) {
      if (e.code === 401) return
    } finally {
      this.setData({ verifySaving: false })
    }
  },

  goBack() {
    wx.navigateBack()
  }
})
