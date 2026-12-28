import request from './request'
import { withFallback, paginate } from './fallback'
import { clone, routes } from '@/data/mock'
import { getMockState, updateMockState } from './mockStore'

const messageCache = {
  1: [
    { id: 1, type: 'text', content: '大家周六下午两点半，武康大楼正门见！', senderId: 11, senderName: '林小满', createdAt: '2026-05-18 10:02:00' },
    { id: 2, type: 'text', content: '收到，我会带相机～', senderId: 12, senderName: '一颗青梅', createdAt: '2026-05-18 10:08:00' },
    { id: 3, type: 'text', content: '天气预报说下午有云，拍建筑应该很好看。', senderId: 13, senderName: '阿盐', createdAt: '2026-05-18 10:14:00' }
  ],
  2: [
    { id: 4, type: 'text', content: '明早 7:20 四行仓库门口集合，我们准时出发。', senderId: 16, senderName: '沈知遥', createdAt: '2026-05-18 21:10:00' }
  ]
}

function normalizeApplication(item) {
  if (!item) return item
  return {
    ...item,
    id: item.id ?? item.memberId ?? item.userId,
    memberId: item.memberId ?? item.id,
    userId: item.userId ?? item.member?.id,
    nickname: item.nickname || item.member?.nickname || '巷游用户',
    avatar: item.avatar || item.member?.avatar || '',
    credit: item.credit ?? item.creditScore ?? 100,
    message: item.message || '',
    createdAt: item.createdAt || item.joinedAt || new Date().toISOString()
  }
}

function enrichTeam(team) {
  const state = getMockState()
  const result = clone(team)
  const rawMembers = result.members || []
  const leader = result.leader || {}
  const leaderId = result.leaderId ?? leader.id
  const leaderName = result.leaderName || leader.nickname || '队长'
  const leaderAvatar = result.leaderAvatar || leader.avatar || ''
  const leaderCredit = result.leaderCredit ?? leader.creditScore ?? leader.credit ?? 100
  const members = rawMembers
    .filter((member) => !member.status || member.status === 'APPROVED')
    .map((member) => ({
      ...member,
      id: member.id ?? member.memberId,
      memberId: member.memberId ?? member.id,
      userId: member.userId ?? member.id,
      role: member.role || (Number(member.userId ?? member.id) === Number(leaderId) ? 'LEADER' : 'MEMBER'),
      credit: member.credit ?? member.creditScore ?? 100,
      nickname: member.nickname || member.member?.nickname || '巷游用户',
      avatar: member.avatar || member.member?.avatar || ''
    }))
  const pendingApplications = rawMembers.filter((member) => member.status === 'PENDING').map(normalizeApplication)
  result.routeTitle = result.routeTitle || result.route?.title || '待定路线'
  result.routeCover = result.routeCover || result.coverUrl || result.route?.coverUrl || ''
  result.routeId = result.routeId ?? result.route?.id
  result.leaderId = leaderId
  result.leaderName = leaderName
  result.leaderAvatar = leaderAvatar
  result.leaderCredit = leaderCredit
  result.leaderVerified = result.leaderVerified ?? leader.verified ?? false
  result.contractFrozen = result.contractFrozen ?? result.depositCredit ?? 0
  result.members = members
  result.membersAll = rawMembers
  result.applications = (result.applications?.length ? result.applications : pendingApplications).map(normalizeApplication)
  result.reviews = (result.reviews || []).map((review) => ({
    ...review,
    fromName: review.fromName || review.fromUser?.nickname || '队友',
    targetName: review.targetName || review.targetUser?.nickname || '队友'
  }))
  result.statusText = result.statusText || {
    RECRUITING: '招募中',
    FULL: '已满员',
    ONGOING: '进行中',
    FINISHED: '已结束',
    DISSOLVED: '已解散'
  }[result.status]
  result.currentMembers = result.currentMembers || members.length || 0
  const me = members.find((member) => Number(member.userId) === Number(state.user.id))
  result.myMemberRole = result.myMemberRole || (result.isLeader ? 'LEADER' : me?.role || '')
  if (state.createdTeamIds.includes(Number(result.id)) && !result.myMemberRole) result.myMemberRole = 'LEADER'
  if (!result.myMemberRole && Number(result.leaderId) === Number(state.user.id)) result.myMemberRole = 'LEADER'
  result.myStatus = result.myStatus || (result.myMemberRole ? 'APPROVED' : '')
  result.joined = Boolean(result.myMemberRole)
  result.pending = result.myStatus === 'PENDING'
  return result
}

function findTeam(id) {
  const team = getMockState().teams.find((item) => Number(item.id) === Number(id))
  return team ? enrichTeam(team) : null
}

export const teamsApi = {
  async list(params = {}) {
    return withFallback(
      async () => {
        const data = await request.get('/teams', { params })
        return { ...data, records: (data.records || []).map(enrichTeam) }
      },
      () => {
        let list = getMockState().teams.map(enrichTeam)
        if (params.status) list = list.filter((team) => team.status === params.status)
        if (params.city) list = list.filter((team) => team.city === params.city)
        if (params.routeId) list = list.filter((team) => Number(team.routeId) === Number(params.routeId))
        return paginate(list, params.page, params.size)
      }
    )
  },

  async create(payload) {
    return withFallback(
      () => request.post('/teams', payload),
      () => {
        const state = getMockState()
        const route = routes.find((item) => Number(item.id) === Number(payload.routeId))
        const newTeam = {
          id: Math.max(0, ...state.teams.map((team) => Number(team.id))) + 1,
          title: payload.title,
          routeId: Number(payload.routeId),
          routeTitle: route?.title || payload.routeTitle || '待定路线',
          routeCover: route?.coverUrl || '',
          city: route?.city || payload.city || '杭州',
          status: 'RECRUITING',
          statusText: '招募中',
          startTime: payload.startTime,
          maxMembers: Number(payload.maxMembers) || 6,
          currentMembers: 1,
          leaderId: state.user.id,
          leaderName: state.user.nickname,
          leaderAvatar: state.user.avatar,
          leaderCredit: state.user.creditScore,
          meetingPoint: payload.meetingPoint,
          meetingLat: payload.meetingLat || route?.spots?.[0]?.lat,
          meetingLng: payload.meetingLng || route?.spots?.[0]?.lng,
          description: payload.description,
          contractFrozen: 10,
          members: [
            {
              id: Date.now(),
              userId: state.user.id,
              nickname: state.user.nickname,
              avatar: state.user.avatar,
              role: 'LEADER',
              credit: state.user.creditScore,
              joinedAt: new Date().toISOString()
            }
          ],
          applications: [],
          reviews: [],
          myMemberRole: 'LEADER'
        }
        updateMockState((current) => {
          current.teams.unshift(newTeam)
          current.createdTeamIds.push(newTeam.id)
          current.user.credit.frozen = Number(current.user.credit.frozen || 0) + 10
          return current
        })
        return newTeam
      }
    )
  },

  async detail(id) {
    return withFallback(
      async () => enrichTeam(await request.get(`/teams/${id}`)),
      () => {
        const team = findTeam(id)
        if (!team) throw new Error('队伍不存在或已解散')
        return team
      }
    )
  },

  async join(id, message = '') {
    return withFallback(
      () => request.post(`/teams/${id}/join`, { message }),
      () => {
        updateMockState((state) => {
          const team = state.teams.find((item) => Number(item.id) === Number(id))
          if (team) {
            team.applications = team.applications || []
            team.applications.push({
              id: Date.now(),
              memberId: Date.now(),
              userId: state.user.id,
              nickname: state.user.nickname,
              avatar: state.user.avatar,
              message,
              credit: state.user.creditScore,
              createdAt: new Date().toISOString()
            })
          }
          return state
        })
        return { success: true, status: 'PENDING' }
      }
    )
  },

  async applications(id) {
    return withFallback(
      async () => (await request.get(`/teams/${id}/applications`)).map(normalizeApplication),
      () => findTeam(id)?.applications || []
    )
  },

  async approve(id, memberId, approve, reason = '') {
    return withFallback(
      () => request.post(`/teams/${id}/approve`, { memberId, approve, reason }),
      () => {
        updateMockState((state) => {
          const team = state.teams.find((item) => Number(item.id) === Number(id))
          if (!team) return state
          const application = team.applications?.find((item) => Number(item.id) === Number(memberId))
          if (approve && application) {
            team.members.push({
              id: Date.now(),
              userId: application.userId,
              nickname: application.nickname,
              avatar: application.avatar,
              role: 'MEMBER',
              credit: application.credit,
              joinedAt: new Date().toISOString()
            })
            team.currentMembers = team.members.length
            if (team.currentMembers >= team.maxMembers) {
              team.status = 'FULL'
              team.statusText = '已满员'
            }
          }
          team.applications = (team.applications || []).filter(
            (item) => Number(item.id) !== Number(memberId)
          )
          return state
        })
        return { success: true }
      }
    )
  },

  async leave(id) {
    return withFallback(
      () => request.post(`/teams/${id}/leave`),
      () => ({ success: true })
    )
  },

  async dissolve(id, reason) {
    return withFallback(
      () => request.post(`/teams/${id}/dissolve`, { reason }),
      () => {
        updateMockState((state) => {
          const team = state.teams.find((item) => Number(item.id) === Number(id))
          if (team) {
            team.status = 'DISSOLVED'
            team.statusText = '已解散'
            team.dissolveReason = reason
          }
          return state
        })
        return { success: true }
      }
    )
  },

  async start(id) {
    return withFallback(
      () => request.post(`/teams/${id}/start`),
      () => {
        updateMockState((state) => {
          const team = state.teams.find((item) => Number(item.id) === Number(id))
          if (team) {
            team.status = 'ONGOING'
            team.statusText = '进行中'
          }
          return state
        })
        return { success: true }
      }
    )
  },

  async finish(id) {
    return withFallback(
      () => request.post(`/teams/${id}/finish`),
      () => {
        updateMockState((state) => {
          const team = state.teams.find((item) => Number(item.id) === Number(id))
          if (team) {
            team.status = 'FINISHED'
            team.statusText = '已结束'
          }
          return state
        })
        return { success: true }
      }
    )
  },

  async review(id, payload) {
    return withFallback(
      () => request.post(`/teams/${id}/review`, payload),
      () => {
        updateMockState((state) => {
          const team = state.teams.find((item) => Number(item.id) === Number(id))
          if (team) {
            team.reviews.push({
              id: Date.now(),
              fromUserId: state.user.id,
              fromName: state.user.nickname,
              targetUserId: payload.targetUserId,
              targetName: payload.targetName || '队友',
              rating: payload.rating,
              content: payload.content,
              createdAt: new Date().toISOString()
            })
          }
          return state
        })
        return { success: true }
      }
    )
  },

  async reviews(id) {
    return withFallback(
      async () =>
        (await request.get(`/teams/${id}/reviews`)).map((review) => ({
          ...review,
          fromName: review.fromName || review.fromUser?.nickname || review.fromNickname || '队友',
          targetName: review.targetName || review.targetUser?.nickname || review.targetNickname || '队友',
          createdAt: review.createdAt || new Date().toISOString()
        })),
      () => findTeam(id)?.reviews || []
    )
  },

  async messages(id, params = {}) {
    return withFallback(
      () => request.get(`/teams/${id}/messages`, { params }),
      () => messageCache[Number(id)] || []
    )
  },

  async sendMessage(id, payload) {
    return withFallback(
      () => request.post(`/teams/${id}/messages`, payload),
      () => {
        const state = getMockState()
        const message = {
          id: Date.now(),
          type: payload.type || 'text',
          content: payload.content,
          durationMs: payload.durationMs || 0,
          senderId: state.user.id,
          senderName: state.user.nickname,
          createdAt: new Date().toISOString(),
          local: true
        }
        messageCache[Number(id)] = [...(messageCache[Number(id)] || []), message]
        return message
      }
    )
  }
}
