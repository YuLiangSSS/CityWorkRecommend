import request from './request'
import { withFallback, paginate } from './fallback'
import { clone } from '@/data/mock'
import { getMockState, updateMockState } from './mockStore'

export const usersApi = {
  async updateProfile(payload) {
    return withFallback(
      () => request.put('/users/me', payload),
      () =>
        updateMockState((state) => {
          state.user = { ...state.user, ...payload }
          return state
        }).user
    )
  },

  async getInterests() {
    return withFallback(
      () => request.get('/users/me/interests'),
      () => clone(getMockState().user.interestTags || [])
    )
  },

  async saveInterests(tags) {
    return withFallback(
      () => request.put('/users/me/interests', { tags }),
      () => {
        updateMockState((state) => {
          state.user.interestTags = tags
          return state
        })
        return tags
      }
    )
  },

  async sendSmsCode(phone) {
    return withFallback(
      () => request.post('/users/me/sms-code', { phone }),
      () => ({ message: '演示验证码：123456', demoCode: '123456' })
    )
  },

  async bindPhone(payload) {
    return withFallback(
      () => request.post('/users/me/bind-phone', payload),
      () => {
        updateMockState((state) => {
          state.user.phone = `${payload.phone.slice(0, 3)}****${payload.phone.slice(-4)}`
          return state
        })
        return { success: true }
      }
    )
  },

  async verify(payload) {
    return withFallback(
      () => request.post('/users/me/verify', payload),
      () => {
        updateMockState((state) => {
          state.user.realNameStatus = 'VERIFIED'
          state.user.realName = `${payload.realName?.slice(0, 1) || '*'}*`
          return state
        })
        return { success: true, status: 'VERIFIED' }
      }
    )
  },

  async getCredit() {
    return withFallback(
      async () => {
        const data = await request.get('/users/me/credit')
        return {
          ...data,
          score: Number(data.score ?? data.creditScore ?? 100),
          level: data.level || (Number(data.score ?? 100) >= 90 ? '优秀' : Number(data.score ?? 100) >= 80 ? '良好' : '受限'),
          frozen: Number(data.frozen ?? data.creditFrozen ?? 0),
          permissions: data.permissions || {
            canCreateTeam: data.canCreateTeam !== false,
            canJoinTeam: data.canCreateTeam !== false,
            priorityRecommend: true
          },
          logs: data.logs || []
        }
      },
      () => clone(getMockState().credit)
    )
  },

  async getCreditLogs(page = 1, size = 10) {
    return withFallback(
      async () => {
        const data = await request.get('/users/me/credit/logs', { params: { page, size } })
        return Array.isArray(data)
          ? { records: data, total: data.length, page, size }
          : { ...data, records: data.records || [] }
      },
      () => paginate(getMockState().credit.logs || [], page, size)
    )
  },

  async getStats() {
    return withFallback(
      async () => {
        const data = await request.get('/users/me/stats')
        return {
          ...data,
          footprints: data.footprints ?? data.checkins ?? 0,
          routes: data.routes ?? data.favorites ?? 0,
          posts: data.posts ?? 0,
          likes: data.likes ?? 0,
          teams: data.teams ?? 0
        }
      },
      () => clone(getMockState().user.stats)
    )
  },

  async deleteAccount() {
    return withFallback(
      () => request.post('/users/me/delete'),
      () => {
        updateMockState((state) => {
          state.deleted = true
          return state
        })
        return { success: true }
      }
    )
  },

  async getNotifications() {
    return withFallback(
      async () => {
        const data = await request.get('/notifications')
        const records = (data.records || data || []).map((item) => ({
          ...item,
          read: Boolean(item.read ?? item.readFlag)
        }))
        return Array.isArray(data) ? records : { ...data, records, total: data.total ?? records.length }
      },
      () => {
        const state = getMockState()
        return { records: state.notifications, total: state.notifications.length }
      }
    )
  },

  async getUnreadCount() {
    return withFallback(
      async () => {
        const data = await request.get('/notifications/unread-count')
        return typeof data === 'object' ? data.count ?? data.unreadCount ?? 0 : data
      },
      () => getMockState().notifications.filter((item) => !item.read).length
    )
  },

  async readNotification(id) {
    return withFallback(
      () => request.put(`/notifications/${id}/read`),
      () => {
        updateMockState((state) => {
          const item = state.notifications.find((entry) => entry.id === Number(id))
          if (item) item.read = true
          return state
        })
        return { success: true }
      }
    )
  },

  async readAllNotifications() {
    return withFallback(
      () => request.put('/notifications/read-all'),
      () => {
        updateMockState((state) => {
          state.notifications.forEach((item) => {
            item.read = true
          })
          return state
        })
        return { success: true }
      }
    )
  },

  async getUserProfile(id) {
    return withFallback(
      () => request.get(`/users/${id}/profile`),
      () => {
        const state = getMockState()
        return { ...clone(state.user), id: Number(id) }
      }
    )
  },

  async blockUser(id) {
    return withFallback(
      () => request.post(`/users/${id}/block`),
      () => ({ blocked: true, userId: Number(id) })
    )
  },

  async unblockUser(id) {
    return withFallback(
      () => request.delete(`/users/${id}/block`),
      () => ({ blocked: false, userId: Number(id) })
    )
  },

  async getBlockStatus(id) {
    return withFallback(
      async () => {
        const data = await request.get(`/users/${id}/block-status`)
        return Boolean(data?.blocked)
      },
      () => false
    )
  },

  async getBlockedUsers() {
    return withFallback(
      () => request.get('/users/me/blocks'),
      () => []
    )
  }
}
