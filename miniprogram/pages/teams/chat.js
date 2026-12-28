const { get, post, uploadFile, resolveUrl } = require('../../utils/request')
const { pageData, pick } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const auth = require('../../utils/auth')
const { WS_BASE } = require('../../utils/config')

Page({
  data: {
    teamId: '',
    teamTitle: '队伍群聊',
    messages: [],
    inputValue: '',
    connected: false,
    connecting: true,
    statusText: '正在连接',
    hasMore: true,
    loadingHistory: false,
    uploading: false,
    voiceMode: false,
    voiceRecording: false,
    voiceCancel: false,
    voiceSeconds: 0,
    playingVoiceId: null,
    scrollIntoView: '',
    uid: null,
    memberCount: 0
  },

  onLoad(options) {
    if (!auth.requireLogin('/pages/teams/chat')) return
    const teamId = options && options.teamId ? options.teamId : ''
    const title = options && options.title ? decodeURIComponent(options.title) : '队伍群聊'
    if (!teamId) {
      wx.showToast({ title: '缺少队伍编号', icon: 'none' })
      return
    }
    this.setData({ teamId, teamTitle: title, uid: auth.getUserId(), voiceMode: false, voiceRecording: false, voiceCancel: false, voiceSeconds: 0, playingVoiceId: null })
    wx.setNavigationBarTitle({ title })
    this.messageSeq = 0
    this.manualClose = false
    this.reconnectAttempts = 0
    this.voiceTimer = null
    this.voiceStartY = 0
    this.voiceCancelled = false
    this.voiceAudio = null
    this.voiceAudioId = null
    this.setupVoiceRecorder()
    this.loadHistory(true).finally(() => this.connectSocket())
    this.networkListener = (res) => {
      if (res.isConnected && !this.data.connected) {
        this.reconnectAttempts = 0
        this.connectSocket()
      }
    }
    wx.onNetworkStatusChange(this.networkListener)
    this.loadTeamInfo()
  },

  onUnload() {
    this.manualClose = true
    this.clearVoiceTimer()
    if (this.recorder && this.data.voiceRecording) {
      try { this.recorder.stop() } catch (e) {}
    }
    if (this.voiceAudio) {
      try { this.voiceAudio.stop(); this.voiceAudio.destroy() } catch (e) {}
      this.voiceAudio = null
    }
    this.clearReconnectTimer()
    if (this.socket) {
      try { this.socket.close({ code: 1000, reason: 'leave page' }) } catch (e) {}
      this.socket = null
    }
    if (this.networkListener && wx.offNetworkStatusChange) {
      wx.offNetworkStatusChange(this.networkListener)
    }
  },

  async loadTeamInfo() {
    try {
      const data = await get(`/teams/${this.data.teamId}`, {}, { silent: true })
      const current = pick(data, ['currentMembers', 'memberCount'], 0)
      const members = pick(data, ['members', 'memberList'], []) || []
      this.setData({
        memberCount: Number(current || (Array.isArray(members) ? members.length : 0))
      })
    } catch (e) {}
  },

  normalizeMessage(raw, previous) {
    const item = raw || {}
    const rawType = String(item.type || 'text').toLowerCase()
    const type = rawType === 'system' ? 'system' : (rawType.indexOf('image') > -1 ? 'image' : (rawType.indexOf('voice') > -1 ? 'voice' : 'text'))
    const senderId = item.senderId || item.userId || (item.sender && item.sender.id) || ''
    const createdAt = item.createdAt || item.createTime || item.time || new Date().toISOString()
    const isSelf = this.data.uid !== null && String(senderId) === String(this.data.uid)
    const timeText = fmt.formatRelative(createdAt)
    return {
      id: item.id || item.messageId || `local-${Date.now()}-${this.messageSeq += 1}`,
      localId: item.localId || '',
      type,
      isImage: type === 'image',
      isVoice: type === 'voice',
      content: type === 'image' || type === 'voice' ? resolveUrl(item.content || item.url || '') : (item.content || item.text || ''),
      durationMs: Number(item.durationMs || item.duration || 0),
      durationText: `${Math.max(1, Math.round(Number(item.durationMs || item.duration || 0) / 1000))}″`,
      senderId,
      senderName: item.senderName || item.nickname || (item.sender && item.sender.nickname) || (isSelf ? '我' : '队友'),
      senderAvatar: fmt.resolveImage((item.sender && item.sender.avatar) || item.senderAvatar || '', '', fmt.avatarFallback()),
      createdAt,
      timeText,
      isSelf,
      pending: !!item.pending,
      failed: !!item.failed
    }
  },

  async loadHistory(initial) {
    if (this.data.loadingHistory || (!initial && !this.data.hasMore)) return
    this.setData({ loadingHistory: true })
    const oldest = initial ? null : this.data.messages[0]
    const params = { size: 30 }
    if (oldest) params.before = oldest.id
    try {
      const data = await get(`/teams/${this.data.teamId}/messages`, params, { silent: true })
      const paged = pageData(data)
      let messages = paged.records.map((item) => this.normalizeMessage(item)).sort((a, b) => {
        return new Date(String(a.createdAt).replace(/-/g, '/')).getTime() - new Date(String(b.createdAt).replace(/-/g, '/')).getTime()
      })
      if (initial) {
        this.setData({
          messages,
          hasMore: paged.hasMore || paged.records.length >= 30,
          loadingHistory: false
        })
        this.scrollToBottom()
      } else {
        const existingIds = {}
        this.data.messages.forEach((m) => { existingIds[m.id] = true })
        messages = messages.filter((m) => !existingIds[m.id])
        this.setData({
          messages: messages.concat(this.data.messages),
          hasMore: paged.hasMore,
          loadingHistory: false
        })
      }
    } catch (e) {
      this.setData({ loadingHistory: false, hasMore: false })
      if (initial) {
        this.appendSystemMessage('历史消息暂时没有加载出来，你仍然可以尝试发送消息。')
      }
    }
  },

  appendSystemMessage(content) {
    const item = this.normalizeMessage({
      id: `system-${Date.now()}`,
      type: 'system',
      content,
      senderName: '系统',
      createdAt: new Date().toISOString()
    })
    this.setData({ messages: this.data.messages.concat(item) })
  },

  connectSocket() {
    if (this.manualClose || this.data.connected || this.data.connecting && this.socket) return
    this.clearReconnectTimer()
    const token = auth.getToken()
    if (!token) return
    this.setData({ connecting: true, statusText: this.reconnectAttempts ? `重连中 (${this.reconnectAttempts})` : '正在连接' })
    const url = `${WS_BASE}/ws/chat?token=${encodeURIComponent(token)}&teamId=${encodeURIComponent(this.data.teamId)}`
    try {
      const socket = wx.connectSocket({
        url,
        header: { Authorization: `Bearer ${token}` },
        timeout: 15000,
        fail: () => this.onSocketClosed()
      })
      this.socket = socket
      socket.onOpen(() => {
        this.reconnectAttempts = 0
        this.setData({ connected: true, connecting: false, statusText: '实时连接中' })
      })
      socket.onMessage((event) => {
        this.handleIncoming(event.data)
      })
      socket.onError(() => {
        this.setData({ connected: false, connecting: false, statusText: '连接异常' })
        this.onSocketClosed()
      })
      socket.onClose(() => {
        this.socket = null
        this.setData({ connected: false, connecting: false, statusText: '连接已断开' })
        this.onSocketClosed()
      })
    } catch (e) {
      this.setData({ connected: false, connecting: false, statusText: '连接失败' })
      this.onSocketClosed()
    }
  },

  handleIncoming(raw) {
    let payload = raw
    if (typeof raw === 'string') {
      try { payload = JSON.parse(raw) } catch (e) { return }
    }
    if (payload && payload.data && !payload.content && !payload.type) payload = payload.data
    if (!payload) return
    const type = String(payload.type || '').toLowerCase()
    if (type === 'ping' || type === 'pong' || type === 'heartbeat') {
      if (type === 'ping' && this.socket) {
        try { this.socket.send({ data: JSON.stringify({ type: 'pong' }) }) } catch (e) {}
      }
      return
    }
    const message = this.normalizeMessage(payload)
    const messages = this.data.messages.slice()
    const pendingIndex = messages.findIndex((m) => m.pending && m.isSelf && m.type === message.type && m.content === message.content)
    if (pendingIndex > -1) {
      messages[pendingIndex] = message
    } else if (message.id && messages.some((m) => String(m.id) === String(message.id))) {
      return
    } else {
      messages.push(message)
    }
    this.setData({ messages })
    this.scrollToBottom()
  },

  onSocketClosed() {
    if (this.manualClose) return
    if (this.reconnectTimer) return
    const attempt = this.reconnectAttempts + 1
    this.reconnectAttempts = attempt
    const wait = Math.min(30000, 1000 * Math.pow(2, Math.min(attempt - 1, 5)))
    this.setData({
      connected: false,
      statusText: `已断开 · ${Math.ceil(wait / 1000)} 秒后重连`
    })
    this.reconnectTimer = setTimeout(() => this.connectSocket(), wait)
  },

  clearReconnectTimer() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
  },

  onInput(e) {
    this.setData({ inputValue: e.detail.value })
  },

  async sendText() {
    const content = this.data.inputValue.trim()
    if (!content) return
    this.setData({ inputValue: '' })
    await this.sendMessage('text', content)
  },

  async sendMessage(type, content, durationMs) {
    if (!content) return
    const localId = `local-${Date.now()}-${this.messageSeq += 1}`
    const temp = this.normalizeMessage({
      id: localId,
      localId,
      type,
      content,
      durationMs: durationMs || 0,
      senderId: this.data.uid,
      senderName: '我',
      createdAt: new Date().toISOString(),
      pending: true
    })
    const messages = this.data.messages.concat(temp)
    this.setData({ messages })
    this.scrollToBottom()

    if (this.data.connected && this.socket) {
      try {
        this.socket.send({
          data: JSON.stringify({ type, content, durationMs: durationMs || 0 }),
          success: () => this.markMessage(localId, { pending: false })
        })
      } catch (e) {
        this.markMessage(localId, { pending: false, failed: true })
        wx.showToast({ title: '消息发送失败', icon: 'none' })
      }
      setTimeout(() => {
        const msg = this.data.messages.find((m) => m.id === localId)
        if (msg && msg.pending) this.markMessage(localId, { pending: false })
      }, 1200)
      return
    }

    try {
      const data = await post(`/teams/${this.data.teamId}/messages`, { type, content, durationMs: durationMs || 0 }, { silent: true })
      const saved = data && (data.id || data.messageId) ? this.normalizeMessage(Object.assign({}, temp, data, { localId: '' })) : Object.assign({}, temp, { pending: false, id: localId })
      this.replaceMessage(localId, saved)
    } catch (e) {
      this.markMessage(localId, { pending: false, failed: true })
      wx.showToast({ title: '消息发送失败，请检查网络', icon: 'none' })
    }
  },

  markMessage(localId, patch) {
    const messages = this.data.messages.map((m) => String(m.id) === String(localId) ? Object.assign({}, m, patch, { pending: patch.pending !== undefined ? patch.pending : m.pending }) : m)
    this.setData({ messages })
  },

  replaceMessage(localId, next) {
    const messages = this.data.messages.map((m) => String(m.id) === String(localId) ? next : m)
    this.setData({ messages })
    this.scrollToBottom()
  },

  setupVoiceRecorder() {
    if (this.recorder) return
    this.recorder = wx.getRecorderManager()
    this.recorder.onStop((res) => this.handleVoiceStop(res))
    this.recorder.onError(() => {
      this.clearVoiceTimer()
      this.setData({ voiceRecording: false, voiceCancel: false, voiceSeconds: 0 })
      wx.showToast({ title: '录音失败，请检查麦克风权限', icon: 'none' })
    })
  },

  toggleVoiceMode() {
    if (this.data.voiceRecording) return
    this.setData({ voiceMode: !this.data.voiceMode, inputValue: '' })
  },

  clearVoiceTimer() {
    if (this.voiceTimer) {
      clearInterval(this.voiceTimer)
      this.voiceTimer = null
    }
  },

  onVoiceStart(e) {
    if (!this.data.voiceMode || this.data.uploading || this.data.voiceRecording) return
    this.voiceStartY = (e.touches && e.touches[0] && e.touches[0].clientY) || 0
    this.voiceCancelled = false
    wx.authorize({
      scope: 'scope.record',
      success: () => this.startVoiceRecording(),
      fail: () => wx.showToast({ title: '请允许使用麦克风后再说话', icon: 'none' })
    })
  },

  startVoiceRecording() {
    this.setupVoiceRecorder()
    this.voiceStartedAt = Date.now()
    this.voiceCancelled = false
    this.setData({ voiceRecording: true, voiceCancel: false, voiceSeconds: 0 })
    if (wx.vibrateShort) wx.vibrateShort({ type: 'light' })
    try {
      this.recorder.start({ duration: 60000, sampleRate: 16000, numberOfChannels: 1, encodeBitRate: 48000, format: 'mp3' })
      this.voiceTimer = setInterval(() => {
        if (this.data.voiceRecording) this.setData({ voiceSeconds: Math.floor((Date.now() - this.voiceStartedAt) / 1000) })
      }, 300)
    } catch (e) {
      this.setData({ voiceRecording: false })
      wx.showToast({ title: '录音启动失败', icon: 'none' })
    }
  },

  onVoiceMove(e) {
    if (!this.data.voiceRecording || !e.touches || !e.touches[0]) return
    const cancel = this.voiceStartY - e.touches[0].clientY > 60
    if (cancel !== this.data.voiceCancel) this.setData({ voiceCancel: cancel })
  },

  onVoiceEnd() {
    if (!this.data.voiceRecording) return
    this.clearVoiceTimer()
    this.voiceCancelled = this.data.voiceCancel
    try { this.recorder.stop() } catch (e) { this.setData({ voiceRecording: false }) }
  },

  onVoiceCancel() {
    if (!this.data.voiceRecording) return
    this.clearVoiceTimer()
    this.voiceCancelled = true
    this.setData({ voiceRecording: false, voiceCancel: false, voiceSeconds: 0 })
    try { this.recorder.stop() } catch (e) {}
  },

  async handleVoiceStop(res) {
    this.clearVoiceTimer()
    const cancelled = this.voiceCancelled
    this.voiceCancelled = false
    this.setData({ voiceRecording: false, voiceCancel: false, voiceSeconds: 0 })
    if (cancelled) return
    const duration = Number((res && res.duration) || 0)
    if (duration < 800) {
      wx.showToast({ title: '说话时间太短', icon: 'none' })
      return
    }
    this.setData({ uploading: true })
    try {
      const url = await uploadFile(res.tempFilePath, { formData: { kind: 'voice' } })
      await this.sendMessage('voice', url, duration)
    } catch (e) {
      // uploadFile 已统一提示
    } finally {
      this.setData({ uploading: false })
    }
  },

  toggleVoicePlay(e) {
    const id = e.currentTarget.dataset.id
    if (!id) return
    const message = this.data.messages.find((m) => String(m.id) === String(id))
    if (!message || !message.isVoice) return
    if (this.data.playingVoiceId === id) {
      if (this.voiceAudio) this.voiceAudio.stop()
      this.voiceAudioId = null
      this.setData({ playingVoiceId: null })
      return
    }
    if (!this.voiceAudio) {
      this.voiceAudio = wx.createInnerAudioContext()
      this.voiceAudio.onEnded(() => {
        this.voiceAudioId = null
        this.setData({ playingVoiceId: null })
      })
      this.voiceAudio.onError(() => {
        this.voiceAudioId = null
        this.setData({ playingVoiceId: null })
        wx.showToast({ title: '语音播放失败', icon: 'none' })
      })
    }
    try { this.voiceAudio.stop() } catch (e) {}
    this.voiceAudio.src = message.content
    this.voiceAudio.play()
    this.voiceAudioId = id
    this.setData({ playingVoiceId: id })
  },

  chooseImage() {
    if (this.data.uploading) return
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: async (res) => {
        const file = res.tempFiles && res.tempFiles[0]
        if (!file) return
        this.setData({ uploading: true })
        try {
          const url = await uploadFile(file.tempFilePath)
          await this.sendMessage('image', url)
        } catch (e) {
          // 上传封装已统一提示
        } finally {
          this.setData({ uploading: false })
        }
      }
    })
  },

  previewImage(e) {
    const url = e.currentTarget.dataset.url
    if (!url) return
    wx.previewImage({ current: url, urls: this.data.messages.filter((m) => m.isImage).map((m) => m.content) })
  },

  scrollToBottom() {
    if (!this.data.messages.length) return
    const last = this.data.messages[this.data.messages.length - 1]
    setTimeout(() => {
      this.setData({ scrollIntoView: `msg-${last.id}` })
    }, 60)
  },

  onScrollUpper() {
    if (this.data.hasMore && !this.data.loadingHistory) this.loadHistory(false)
  },

  loadOlder() {
    this.loadHistory(false)
  },

  noop() {}
})
