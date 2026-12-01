import request from './request'
import { withFallback } from './fallback'
import { adminAccounts, clone, currentUser } from '@/data/mock'
import { getMockState } from './mockStore'

const wait = (ms = 260) => new Promise((resolve) => setTimeout(resolve, ms))

function normalizeUser(user, role) {
  if (!user) return null
  const normalized = { ...user }
  normalized.role = user.role || role || 'USER'
  normalized.creditScore = Number(user.creditScore ?? user.credit ?? 100)
  normalized.frozenScore = Number(user.creditFrozen ?? user.frozenScore ?? 0)
  normalized.creditLevel =
    user.creditLevel || (normalized.creditScore >= 90 ? '优秀' : normalized.creditScore >= 80 ? '良好' : '受限')
  normalized.level = user.level || `Lv.${Math.max(1, Math.min(9, Math.floor(normalized.creditScore / 18) + 1))}`
  normalized.realNameStatus =
    user.realNameStatus || (user.verified || user.realNameVerified ? 'VERIFIED' : 'UNVERIFIED')
  normalized.interestTags = user.interestTags || user.interests || []
  normalized.membership =
    user.membership ||
    (user.vipLevel
      ? { active: true, name: `巷游会员 Lv.${user.vipLevel}`, expireAt: user.membershipExpireAt || '' }
      : { active: false, name: '', expireAt: '' })
  normalized.stats = user.stats || normalized.stats || {}
  return normalized
}

function normalizeAuthPayload(data, role) {
  if (!data) return null
  const token = data.token || data.accessToken || data.jwt || data
  const user = data.user || data.profile || data.userInfo || null
  if (typeof token === 'string' && user) {
    return { token, user: normalizeUser(user, role) }
  }
  if (typeof token === 'string' && role) {
    return { token, user: normalizeUser(clone(currentUser), role) }
  }
  return data
}

export const authApi = {
  async devLogin(role = 'USER', nickname = '') {
    return withFallback(
      async () => {
        const data = await request.post('/auth/dev-login', { role, nickname })
        return normalizeAuthPayload(data, role)
      },
      async () => {
        await wait()
        const user = clone(getMockState().user)
        Object.assign(user, {
          role,
          nickname: nickname || (role === 'LEADER' ? '林小满' : user.nickname),
          level: role === 'LEADER' ? 'Lv.7' : user.level
        })
        return { token: `demo-${role.toLowerCase()}-token`, user }
      }
    )
  },

  async wechatLogin(payload) {
    return withFallback(
      async () => normalizeAuthPayload(await request.post('/auth/wechat-login', payload), 'USER'),
      async () => {
        await wait(380)
        const user = clone(getMockState().user)
        user.nickname = payload?.nickname || user.nickname
        return { token: 'demo-wechat-token', user }
      }
    )
  },

  async adminLogin(username, password) {
    const account = adminAccounts.find(
      (item) => item.username === username && item.password === password
    )
    return withFallback(
      async () => {
        const data = await request.post('/auth/admin-login', { username, password })
        const payload = normalizeAuthPayload(data, account?.role || 'ADMIN')
        return {
          ...payload,
          user: {
            ...(payload.user || {}),
            nickname: payload.user?.nickname || account?.name || username,
            role: payload.user?.role || account?.role || 'ADMIN'
          }
        }
      },
      async () => {
        await wait(320)
        if (!account) {
          const error = new Error('账号或密码错误')
          error.code = 400
          throw error
        }
        return {
          token: `demo-admin-token-${account.role.toLowerCase()}`,
          user: {
            id: 900,
            nickname: account.name,
            username: account.username,
            avatar: '',
            role: account.role,
            admin: true
          }
        }
      }
    )
  },

  async me() {
    return withFallback(
      async () => normalizeUser(await request.get('/auth/me'), 'USER'),
      async () => normalizeUser(clone(getMockState().user), 'USER')
    )
  },

  async logout() {
    try {
      await request.post('/auth/logout')
    } catch {
      // Local logout must always succeed, even with no backend.
    }
    return true
  }
}
