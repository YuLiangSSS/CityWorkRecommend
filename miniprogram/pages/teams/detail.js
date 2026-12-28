const { get, post } = require('../../utils/request')
const { normalizeTeam, normalizeTeamMember, normalizeComment, pick } = require('../../utils/adapters')
const fmt = require('../../utils/format')
const demo = require('../../utils/demo')
const auth = require('../../utils/auth')
const { requestTeamMessages } = require('../../utils/subscribe')

Page({
  data: {
    id: '',
    team: null,
    loading: true,
    offline: false,
    isLeader: false,
    isMember: false,
    canApply: false,
    applyPending: false,
    applications: [],
    reviews: [],
    uid: null,
    showJoin: false,
    joinMessage: '',
    showReview: false,
    reviewTarget: null,
    reviewRating: 5,
    reviewContent: '',
    stars: [
      { value: 1, lit: true },
      { value: 2, lit: true },
      { value: 3, lit: true },
      { value: 4, lit: true },
      { value: 5, lit: true }
    ],
    actionBusy: false,
    statusSteps: []
  },

  onLoad(options) {
    if (!auth.requireLogin('/pages/teams/detail')) return
    const id = options && options.id ? options.id : ''
    if (!id) {
      this.setData({ loading: false })
      wx.showToast({ title: '缺少队伍编号', icon: 'none' })
      return
    }
    this.setData({ id, uid: auth.getUserId() })
    this.loadDetail()
  },

  onShow() {
    if (this.data.team && !this.data.loading) this.loadDetail()
  },

  onPullDownRefresh() {
    this.loadDetail().finally(() => wx.stopPullDownRefresh())
  },

  async loadDetail() {
    if (!this.data.team) this.setData({ loading: true })
    try {
      const data = await get(`/teams/${this.data.id}`, {}, { silent: true })
      const team = normalizeTeam(data)
      this.applyTeam(team, false)
    } catch (e) {
      if (e.code === 401) return
      const raw = demo.teams.find((t) => String(t.id) === String(this.data.id)) || demo.teams[0]
      const team = normalizeTeam(raw)
      this.applyTeam(team, true)
      this.loadReviews(true)
    }
  },

  applyTeam(team, offline) {
    const uid = this.data.uid
    const members = team.members && team.members.length ? team.members : [team.leader]
    team.members = members.map((m) => Object.assign({}, m, {
      isSelf: String(m.id) === String(uid),
      roleText: m.isLeader || String(m.id) === String(team.leaderId) ? '队长' : '队员'
    }))
    const isMember = !!(team.isMember || team.isLeader || team.members.some((m) => String(m.id) === String(uid)))
    const isLeader = !!(team.isLeader || String(team.leaderId) === String(uid))
    const status = String(team.status).toUpperCase()
    const isRecruiting = status === 'RECRUITING' || status === 'FULL' || status === 'OPEN'
    const isOngoing = status === 'ONGOING' || status === 'STARTED'
    const isFinished = status === 'FINISHED' || status === 'ENDED'
    team.members = team.members.map((m) => Object.assign({}, m, {
      showReviewEntry: isFinished && isMember && !m.isSelf
    }))
    const applyPending = String(team.myStatus || '').toUpperCase() === 'PENDING'
    const canApply = !isMember && !isLeader && status === 'RECRUITING' && team.remaining > 0 && !applyPending
    const teamDecorated = Object.assign({}, team, {
      dateText: fmt.formatDateTimeCN(team.startTime),
      relativeText: fmt.formatRelative(team.startTime),
      contractText: `冻结 ${team.contractCredit} 信用分契约金`,
      memberPercent: Math.min(100, Math.round(team.currentMembers / team.maxMembers * 100)),
      statusTone: status === 'RECRUITING' || status === 'FULL' || status === 'OPEN' ? 'recruiting' : (isOngoing ? 'ongoing' : 'finished')
    })
    this.setData({
      team: teamDecorated,
      loading: false,
      offline,
      isLeader,
      isMember,
      canApply,
      applyPending,
      isRecruiting,
      isOngoing,
      isFinished,
      canLeave: isMember && !isLeader && !isFinished,
      canStart: isLeader && isRecruiting,
      canFinish: isLeader && isOngoing,
      showChat: isMember || isLeader,
      statusSteps: this.buildStatusSteps(status)
    })
    wx.setNavigationBarTitle({ title: team.title })
    if (isLeader) this.loadApplications()
    if (status === 'FINISHED' || status === 'ENDED') this.loadReviews(offline)
  },

  buildStatusSteps(status) {
    const order = ['RECRUITING', 'ONGOING', 'FINISHED']
    let current = 0
    if (status === 'FULL') current = 0
    if (status === 'ONGOING' || status === 'STARTED') current = 1
    if (status === 'FINISHED' || status === 'ENDED') current = 2
    return [
      { label: '招募', state: current >= 0 ? 'done' : '' },
      { label: '出发', state: current >= 1 ? 'done' : (current === 0 ? 'next' : '') },
      { label: '结束', state: current >= 2 ? 'done' : '' }
    ]
  },

  async loadApplications() {
    try {
      const data = await get(`/teams/${this.data.id}/applications`, {}, { silent: true })
      const raw = Array.isArray(data) ? data : (pick(data, ['records', 'list', 'applications'], []) || [])
      const applications = (Array.isArray(raw) ? raw : []).map((item) => {
        const member = normalizeTeamMember(item)
        return Object.assign(member, {
          applyMemberId: item.memberId || item.userId || item.id,
          timeText: fmt.formatRelative(item.joinedAt || item.createdAt || item.createTime),
          applyMessage: item.message || item.applyMessage || '想和你一起走这段路。'
        })
      })
      this.setData({ applications })
    } catch (e) {
      if (this.data.offline) {
        const rawTeam = demo.teams.find((t) => String(t.id) === String(this.data.id))
        const applications = rawTeam && rawTeam.applications
          ? rawTeam.applications.map((item) => Object.assign(normalizeTeamMember(item), {
            applyMemberId: item.id,
            timeText: '刚刚',
            applyMessage: item.message
          }))
          : []
        this.setData({ applications })
      }
    }
  },

  async loadReviews(offline) {
    try {
      const data = await get(`/teams/${this.data.id}/reviews`, {}, { silent: true })
      const raw = Array.isArray(data) ? data : (pick(data, ['records', 'list', 'reviews'], []) || [])
      const reviews = (Array.isArray(raw) ? raw : []).map((item) => Object.assign(normalizeComment(item), {
        rating: Number(item.rating) || 5,
        starText: '★★★★★'.slice(0, Number(item.rating) || 5) + '☆☆☆☆☆'.slice(0, 5 - (Number(item.rating) || 5)),
        targetName: item.targetName || (item.target && item.target.nickname) || '',
        reviewerName: item.reviewerName || (item.reviewer && item.reviewer.nickname) || (item.user && item.user.nickname) || '同行队友'
      }))
      this.setData({ reviews })
    } catch (e) {}
  },

  openJoin() {
    if (!this.data.canApply) return
    this.setData({ showJoin: true, joinMessage: '想和你们一起走这段路。' })
  },

  closeJoin() {
    this.setData({ showJoin: false })
  },

  onJoinInput(e) {
    this.setData({ joinMessage: e.detail.value })
  },

  async submitJoin() {
    if (this.data.actionBusy) return
    this.setData({ actionBusy: true })
    try {
      await requestTeamMessages()
      await post(`/teams/${this.data.id}/join`, { message: this.data.joinMessage.trim() }, { loading: '正在申请' })
      this.setData({ showJoin: false, applyPending: true, canApply: false })
      wx.showToast({ title: '申请已发出，等待队长回应', icon: 'none' })
      this.loadDetail()
    } catch (e) {
      if (e.code === 401) return
      wx.showModal({ title: '申请没有发出', content: e.message || '请稍后再试', showCancel: false })
    } finally {
      this.setData({ actionBusy: false })
    }
  },

  approveApplication(e) {
    const memberId = e.currentTarget.dataset.id
    const approve = e.currentTarget.dataset.approve === 'true' || e.currentTarget.dataset.approve === true
    this.handleApplication(memberId, approve)
  },

  async handleApplication(memberId, approve) {
    if (this.data.actionBusy) return
    this.setData({ actionBusy: true })
    try {
      await post(`/teams/${this.data.id}/approve`, {
        memberId,
        approve,
        reason: approve ? '' : '队长暂未通过本次申请'
      }, { silent: true })
      wx.showToast({ title: approve ? '已通过申请' : '已婉拒申请', icon: 'none' })
      this.loadApplications()
      this.loadDetail()
    } catch (e) {
      if (e.code === 401) return
      wx.showToast({ title: e.message || '审批失败', icon: 'none' })
    } finally {
      this.setData({ actionBusy: false })
    }
  },

  confirmAction(e) {
    const action = e.currentTarget.dataset.action
    const config = {
      start: { title: '开始行程', content: '确认为队伍开始行程？队员会收到状态提醒。', path: 'start' },
      finish: { title: '结束行程', content: '确认结束这段旅程？结束后队员可以互相评价。', path: 'finish' },
      leave: { title: '退出队伍', content: '退出后将从队伍中移除；临近出发按规则扣除契约金。', path: 'leave', danger: true },
      dissolve: { title: '解散队伍', content: '解散后成员契约金全额返还，此操作不可撤销。', path: 'dissolve', danger: true }
    }[action]
    if (!config) return
    wx.showModal({
      title: config.title,
      content: config.content,
      confirmText: config.title,
      confirmColor: config.danger ? '#C65431' : '#1F4E3D',
      success: (res) => {
        if (res.confirm) this.doAction(action, config)
      }
    })
  },

  async doAction(action, config) {
    if (this.data.actionBusy) return
    this.setData({ actionBusy: true })
    try {
      let payload = {}
      if (action === 'dissolve') payload = { reason: '队长结束本次组队' }
      await post(`/teams/${this.data.id}/${config.path}`, payload, { loading: '处理中' })
      wx.showToast({ title: config.title + '成功', icon: 'none' })
      if (action === 'leave' || action === 'dissolve') {
        setTimeout(() => wx.navigateBack(), 500)
      } else {
        this.loadDetail()
      }
    } catch (e) {
      if (e.code === 401) return
      wx.showModal({ title: '操作没有完成', content: e.message || '请检查服务后重试', showCancel: false })
    } finally {
      this.setData({ actionBusy: false })
    }
  },

  openReview(e) {
    const id = e.currentTarget.dataset.id
    const target = this.data.team.members.find((m) => String(m.id) === String(id))
    if (!target) return
    this.setData({ showReview: true, reviewTarget: target, reviewRating: 5, reviewContent: '', stars: this.starState(5) })
  },

  closeReview() {
    this.setData({ showReview: false })
  },

  setRating(e) {
    const rating = Number(e.currentTarget.dataset.star)
    this.setData({ reviewRating: rating, stars: this.starState(rating) })
  },

  starState(rating) {
    return [1, 2, 3, 4, 5].map((value) => ({ value, lit: value <= rating }))
  },

  onReviewInput(e) {
    this.setData({ reviewContent: e.detail.value })
  },

  async submitReview() {
    if (this.data.actionBusy || !this.data.reviewTarget) return
    this.setData({ actionBusy: true })
    try {
      await post(`/teams/${this.data.id}/review`, {
        targetUserId: this.data.reviewTarget.id,
        rating: this.data.reviewRating,
        content: this.data.reviewContent.trim()
      }, { loading: '提交评价' })
      wx.showToast({ title: '评价已留下', icon: 'none' })
      this.setData({ showReview: false })
      this.loadReviews()
    } catch (e) {
      if (e.code === 401) return
      wx.showToast({ title: e.message || '评价失败', icon: 'none' })
    } finally {
      this.setData({ actionBusy: false })
    }
  },

  goChat() {
    if (!this.data.isMember && !this.data.isLeader) {
      wx.showToast({ title: '入队后才能查看群聊', icon: 'none' })
      return
    }
    wx.navigateTo({ url: `/pages/teams/chat?teamId=${this.data.id}&title=${encodeURIComponent(this.data.team.title)}` })
  },

  goRoute() {
    const routeId = this.data.team && this.data.team.routeId
    if (routeId) wx.navigateTo({ url: `/pages/routes/detail?id=${routeId}` })
  },

  goUser(e) {
    const userId = e.currentTarget.dataset.userId
    if (userId) wx.navigateTo({ url: `/pages/user/profile?id=${userId}` })
  },

  openMeeting() {
    const team = this.data.team
    if (!team || !team.meetingLat || !team.meetingLng) {
      wx.showToast({ title: '集合点坐标待补充', icon: 'none' })
      return
    }
    wx.openLocation({
      latitude: team.meetingLat,
      longitude: team.meetingLng,
      name: team.meetingPoint,
      address: team.city,
      scale: 17
    })
  },

  reportTeam() {
    wx.showModal({
      title: '举报队伍',
      content: '若队伍存在违规或欺诈骗局，请描述情况，运营会尽快处理。',
      editable: true,
      placeholderText: '填写举报理由',
      confirmText: '提交举报',
      success: (res) => {
        if (!res.confirm) return
        post('/reports', {
          targetType: 'TEAM',
          targetId: this.data.id,
          reason: '用户举报',
          detail: res.content || '队伍信息异常'
        }, { loading: '提交中' }).then(() => {
          wx.showToast({ title: '举报已提交', icon: 'none' })
        }).catch(() => {})
      }
    })
  },

  retry() {
    this.loadDetail()
  },

  noop() {},

  onShareAppMessage() {
    return {
      title: this.data.team ? `${this.data.team.title} · 一起走走吧` : '巷游组队',
      path: `/pages/teams/detail?id=${this.data.id}`,
      imageUrl: this.data.team ? this.data.team.cover : '/assets/images/hero-home.jpg'
    }
  }
})
