import request from './request'
import { withFallback, paginate, matchKeyword } from './fallback'
import { adminData, clone } from '@/data/mock'
import { getMockState, updateMockState } from './mockStore'
import { normalizeRoute } from './routes'
import { normalizePost } from './community'

function adminState() {
  return getMockState().admin
}

function asPage(data) {
  if (Array.isArray(data)) return { records: data, total: data.length, page: 1, size: data.length || 10 }
  return data || { records: [], total: 0, page: 1, size: 10 }
}

function normalizeAdminUser(user) {
  return {
    ...user,
    credit: Number(user.credit ?? user.creditScore ?? 100),
    level: user.level || `Lv.${Math.max(1, Math.min(9, Math.floor(Number(user.creditScore ?? 100) / 18) + 1))}`,
    joinedAt: user.joinedAt || user.createdAt,
    posts: Number(user.posts ?? 0),
    teams: Number(user.teams ?? 0),
    verified: Boolean(user.verified ?? user.realNameStatus === 'VERIFIED')
  }
}

function normalizeAdminPost(post) {
  const normalized = normalizePost(post)
  return {
    ...normalized,
    userId: normalized.userId,
    nickname: normalized.nickname,
    auditReason: normalized.auditReason || normalized.reason || ''
  }
}

function normalizeAdminReport(report) {
  const targetLabel = { POST: '动态', USER: '用户', TEAM: '队伍', ROUTE: '路线', COMMENT: '评论' }[report.targetType] || '内容'
  const status = report.status === 'HANDLED' ? 'RESOLVED' : (report.status || 'PENDING')
  return {
    ...report,
    targetName: report.targetName || `${targetLabel} #${report.targetId}`,
    reporter: report.reporter?.nickname || report.reporter || '匿名用户',
    status,
    backendStatus: report.status,
    handleResult: report.handleResult || report.result || '',
    autoStatus: report.autoStatus || '',
    autoResult: report.autoResult || '',
    action: report.action || '',
    actionResult: report.actionResult || ''
  }
}

function normalizeAdminRoute(route) {
  const normalized = normalizeRoute(route)
  return {
    ...normalized,
    official: route.official !== false,
    auditReason: route.auditReason || '',
    spots: (route.spots || []).map((spot, index) => ({
      ...spot,
      id: spot.id,
      order: spot.order ?? spot.seqNo ?? index + 1,
      name: spot.name,
      address: spot.address || '',
      lat: spot.lat,
      lng: spot.lng,
      description: spot.description || '',
      imageUrl: spot.imageUrl || ''
    })),
    updatedAt: route.updatedAt || route.createdAt
  }
}

function normalizeAdminCoupon(coupon) {
  return {
    ...coupon,
    type: coupon.type || 'DISCOUNT',
    discount: coupon.discount || coupon.discountDesc || '',
    discountDesc: coupon.discountDesc || coupon.discount || '',
    threshold: Number(coupon.threshold ?? 0),
    used: Number(coupon.used ?? coupon.usedCount ?? 0),
    usedCount: Number(coupon.usedCount ?? coupon.used ?? 0)
  }
}

function normalizeSettlement(settlement) {
  const gross = Number(settlement.gross ?? settlement.totalAmount ?? 0)
  const commission = Number(settlement.commission ?? settlement.commissionAmount ?? 0)
  return {
    ...settlement,
    period:
      settlement.period ||
      `${String(settlement.periodStart || '').slice(0, 10)} ~ ${String(settlement.periodEnd || '').slice(0, 10)}`,
    gross,
    commission,
    payable: Number(settlement.payable ?? gross - commission),
    status: settlement.status === 'PAID' ? 'SETTLED' : settlement.status
  }
}

function normalizeConfigs(data) {
  return {
    ...data,
    cfWeight: Number(data.cfWeight ?? data['recommend.cfWeight'] ?? 0.35),
    interestWeight: Number(data.interestWeight ?? data['recommend.interestWeight'] ?? 0.3),
    distanceWeight: Number(data.distanceWeight ?? data['recommend.distanceWeight'] ?? 0.2),
    hotWeight: Number(data.hotWeight ?? data['recommend.hotWeight'] ?? 0.15),
    candidateLimit: Number(data.candidateLimit ?? data['recommend.candidateLimit'] ?? 80),
    coldStartThreshold: Number(data.coldStartThreshold ?? data['recommend.coldStartThreshold'] ?? 5)
  }
}

function buildRoutePayload(payload) {
  return {
    ...payload,
    distanceKm: payload.distanceKm ?? payload.distance,
    durationMin: payload.durationMin ?? payload.duration,
    spots: (payload.spots || []).map((spot, index) => ({
      ...spot,
      seqNo: spot.seqNo ?? spot.order ?? index + 1,
      address: spot.address || '',
      imageUrl: spot.imageUrl || ''
    }))
  }
}

function buildCouponPayload(payload) {
  return {
    ...payload,
    discountDesc: payload.discountDesc || payload.discount || '',
    commissionRate: payload.commissionRate ?? 0.1
  }
}

function logAction(state, action, module) {
  state.admin.auditLogs.unshift({
    id: Date.now(),
    operator: 'admin',
    role: 'ADMIN',
    action,
    module,
    ip: '127.0.0.1',
    createdAt: new Date().toISOString()
  })
}

export const adminApi = {
  async getSummary() {
    return withFallback(
      async () => {
        const data = await request.get('/admin/dashboard/summary')
        return [
          { key: 'dau', label: '今日活跃用户', value: Number(data.dau ?? 0).toLocaleString(), caption: `注册用户 ${Number(data.totalUsers ?? 0).toLocaleString()}`, icon: 'users', tone: 'green' },
          { key: 'routes', label: '上架路线', value: Number(data.totalRoutes ?? 0).toLocaleString(), caption: '官方路线库', icon: 'route', tone: 'orange' },
          { key: 'successRate', label: '组队成团率', value: `${data.teamRate ?? 0}%`, caption: '已结束 / 全部队伍', icon: 'team', tone: 'gold' },
          { key: 'redeemRate', label: '优惠券核销率', value: `${data.couponRate ?? 0}%`, caption: '核销 / 领取', icon: 'ticket', tone: 'blue' },
          { key: 'checkins', label: '累计打卡数', value: Number(data.totalCheckins ?? 0).toLocaleString(), caption: '有效地理围栏打卡', icon: 'pin', tone: 'green' },
          { key: 'conversion', label: '推荐转化率', value: `${data.recommendCtr ?? 0}%`, caption: '收藏 / 路线浏览', icon: 'spark', tone: 'orange' }
        ]
      },
      () => clone(adminState().summary || adminData.summary)
    )
  },

  async getTrend(days = 7) {
    return withFallback(
      async () => {
        const data = await request.get('/admin/dashboard/trend', { params: { days } })
        if (Array.isArray(data)) return data
        return (data.labels || []).map((label, index) => ({
          date: label,
          dau: Number(data.users?.[index] ?? 0),
          checkins: Number(data.checkins?.[index] ?? 0),
          teams: Number(data.teams?.[index] ?? 0),
          posts: Number(data.posts?.[index] ?? 0)
        }))
      },
      () => clone(Number(days) === 30 ? adminState().trend30 : adminState().trend7)
    )
  },

  async getHeatmap() {
    return withFallback(
      async () => {
        const data = await request.get('/admin/dashboard/heatmap')
        return (data || []).map((item) => ({
          ...item,
          value: Number(item.value ?? item.count ?? 0),
          route: item.route || '城市路线'
        }))
      },
      () => clone(adminState().heatmap)
    )
  },

  async getFunnel() {
    return withFallback(
      async () => {
        const data = await request.get('/admin/dashboard/funnel')
        const stages = data.stages || data || []
        const max = Math.max(1, ...stages.map((stage) => Number(stage.count ?? stage.value ?? 0)))
        return stages.map((stage) => ({
          stage: stage.stage || stage.name,
          value: Number(stage.value ?? (Number(stage.count || 0) / max) * 100),
          count: Number(stage.count ?? stage.value ?? 0)
        }))
      },
      () => clone(adminState().funnel)
    )
  },

  async getRecommendReport() {
    return withFallback(
      async () => {
        const data = await request.get('/admin/dashboard/recommend')
        if (Array.isArray(data)) return data
        return [
          { name: '路线浏览', click: Number(data.views ?? 0), conversion: Number(data.clickRate ?? 0), color: '#1F4E3D' },
          { name: '路线收藏', click: Number(data.favorites ?? 0), conversion: Number(data.conversionRate ?? 0), color: '#5F8874' },
          { name: '完成打卡', click: Number(data.checkins ?? 0), conversion: Math.min(100, Number(data.conversionRate ?? 0) + 8), color: '#E66A3C' }
        ]
      },
      () => clone(adminState().recommend)
    )
  },

  async getUsers(params = {}) {
    return withFallback(
      async () => {
        const data = asPage(await request.get('/admin/users', { params }))
        return { ...data, records: (data.records || []).map(normalizeAdminUser) }
      },
      () => {
        let list = adminState().users.slice()
        if (params.keyword) {
          list = list.filter(
            (user) => matchKeyword(user.nickname, params.keyword) || matchKeyword(user.phone, params.keyword)
          )
        }
        if (params.role) list = list.filter((user) => user.role === params.role)
        if (params.status) list = list.filter((user) => user.status === params.status)
        return paginate(list, params.page, params.size)
      }
    )
  },

  async updateUserStatus(id, status) {
    return withFallback(
      () => request.put(`/admin/users/${id}/status`, { status }),
      () => {
        updateMockState((state) => {
          const user = state.admin.users.find((item) => Number(item.id) === Number(id))
          if (user) user.status = status
          logAction(state, `${status === 'BANNED' ? '封禁' : '解封'}用户 ${user?.nickname || id}`, '用户管理')
          return state
        })
        return { success: true }
      }
    )
  },

  async interveneCredit(id, delta, reason) {
    return withFallback(
      () => request.post(`/admin/users/${id}/credit`, { delta, reason }),
      () => {
        updateMockState((state) => {
          const user = state.admin.users.find((item) => Number(item.id) === Number(id))
          if (user) user.credit = Math.max(0, Number(user.credit) + Number(delta))
          logAction(state, `干预用户 ${user?.nickname || id} 信用分（${delta > 0 ? '+' : ''}${delta}）`, '用户管理')
          return state
        })
        return { success: true }
      }
    )
  },

  async getPosts(params = {}) {
    return withFallback(
      async () => {
        const data = asPage(await request.get('/admin/posts', { params }))
        return { ...data, records: (data.records || []).map(normalizeAdminPost) }
      },
      () => {
        let list = adminState().adminPosts.slice()
        if (params.status) list = list.filter((post) => post.status === params.status)
        if (params.keyword) {
          list = list.filter(
            (post) => matchKeyword(post.content, params.keyword) || matchKeyword(post.nickname, params.keyword)
          )
        }
        return paginate(list, params.page, params.size)
      }
    )
  },

  async auditPost(id, status, reason = '') {
    return withFallback(
      () => request.put(`/admin/posts/${id}/audit`, { status, reason }),
      () => {
        updateMockState((state) => {
          const post = state.admin.adminPosts.find((item) => Number(item.id) === Number(id))
          if (post) {
            post.status = status
            post.auditReason = reason
          }
          logAction(state, `${status === 'PUBLISHED' ? '通过' : status === 'REJECTED' ? '驳回' : '下架'}动态 #${id}`, '内容审核')
          return state
        })
        return { success: true }
      }
    )
  },

  async getReports(params = {}) {
    return withFallback(
      async () => {
        const backendStatus = params.status === 'HANDLED' ? 'RESOLVED' : params.status
        const data = asPage(await request.get('/admin/reports', { params: { ...params, status: backendStatus } }))
        return { ...data, records: (data.records || []).map(normalizeAdminReport) }
      },
      () => {
        let list = adminState().reports.slice()
        if (params.status) list = list.filter((report) => report.status === params.status || (params.status === 'RESOLVED' && report.status === 'HANDLED'))
        return paginate(list, params.page, params.size)
      }
    )
  },

  async handleReport(id, payload) {
    return withFallback(
      () =>
        request.put(`/admin/reports/${id}/handle`, {
          ...payload,
          status: payload.status === 'HANDLED' ? 'RESOLVED' : payload.status
        }),
      () => {
        updateMockState((state) => {
          const report = state.admin.reports.find((item) => Number(item.id) === Number(id))
          if (report) {
            report.status = payload.status || 'HANDLED'
            report.handleResult = payload.result
          }
          logAction(state, `处理举报工单 #${id}：${payload.result}`, '举报处理')
          return state
        })
        return { success: true }
      }
    )
  },

  async getRoutes(params = {}) {
    return withFallback(
      async () => {
        const data = asPage(await request.get('/admin/routes', { params }))
        return { ...data, records: (data.records || []).map(normalizeAdminRoute) }
      },
      () => {
        let list = adminState().adminRoutes.slice()
        if (params.keyword) {
          list = list.filter(
            (route) => matchKeyword(route.title, params.keyword) || matchKeyword(route.city, params.keyword)
          )
        }
        if (params.status) list = list.filter((route) => route.status === params.status)
        if (params.official !== undefined && params.official !== '') {
          list = list.filter((route) => Boolean(route.official) === Boolean(params.official))
        }
        return paginate(list, params.page, params.size)
      }
    )
  },

  async createRoute(payload) {
    return withFallback(
      () => request.post('/admin/routes', buildRoutePayload(payload)),
      () => {
        updateMockState((state) => {
          const route = {
            ...payload,
            id: Math.max(0, ...state.admin.adminRoutes.map((item) => Number(item.id))) + 1,
            favoriteCount: 0,
            viewCount: 0,
            checkinCount: 0,
            status: payload.status || 'PUBLISHED',
            updatedAt: new Date().toISOString()
          }
          state.admin.adminRoutes.unshift(route)
          logAction(state, `新增官方路线「${route.title}」`, '路线库')
          return state
        })
        return { success: true }
      }
    )
  },

  async updateRoute(id, payload) {
    return withFallback(
      () => request.put(`/admin/routes/${id}`, buildRoutePayload(payload)),
      () => {
        updateMockState((state) => {
          const index = state.admin.adminRoutes.findIndex((item) => Number(item.id) === Number(id))
          if (index > -1) {
            state.admin.adminRoutes[index] = {
              ...state.admin.adminRoutes[index],
              ...payload,
              updatedAt: new Date().toISOString()
            }
          }
          logAction(state, `编辑官方路线「${payload.title || id}」`, '路线库')
          return state
        })
        return { success: true }
      }
    )
  },

  async updateRouteStatus(id, status) {
    return withFallback(
      () => request.put(`/admin/routes/${id}/status`, { status }),
      () => {
        updateMockState((state) => {
          const route = state.admin.adminRoutes.find((item) => Number(item.id) === Number(id))
          if (route) route.status = status
          logAction(state, `${status === 'PUBLISHED' ? '上架' : '下架'}路线 #${id}`, '路线库')
          return state
        })
        return { success: true }
      }
    )
  },

  async reviewCustomRoute(id, payload) {
    return withFallback(
      () => request.post(`/admin/routes/${id}/review`, payload),
      () => {
        updateMockState((state) => {
          const route = state.admin.adminRoutes.find((item) => Number(item.id) === Number(id))
          if (route) {
            route.status = payload.approve ? 'PUBLISHED' : 'REJECTED'
            route.auditReason = payload.reason || (payload.approve ? '管理员复核通过' : '管理员复核不通过')
          }
          logAction(state, `${payload.approve ? '通过' : '驳回'}自定义路线 #${id}：${route?.title || ''}`, '路线审核')
          return state
        })
        return { success: true }
      }
    )
  },

  async getTeams(params = {}) {
    return withFallback(
      async () => {
        const data = asPage(await request.get('/admin/teams', { params }))
        return {
          ...data,
          records: (data.records || []).map((team) => ({
            ...team,
            contractFrozen: team.contractFrozen ?? team.depositCredit ?? 0,
            risk: team.risk || (team.reports > 0 ? 'HIGH' : 'NORMAL')
          }))
        }
      },
      () => {
        let list = adminState().adminTeams.slice()
        if (params.status) list = list.filter((team) => team.status === params.status)
        if (params.keyword) {
          list = list.filter(
            (team) => matchKeyword(team.title, params.keyword) || matchKeyword(team.leaderName, params.keyword)
          )
        }
        return paginate(list, params.page, params.size)
      }
    )
  },

  async interveneTeam(id, payload) {
    return withFallback(
      () => request.post(`/admin/teams/${id}/intervene`, payload),
      () => {
        updateMockState((state) => {
          const team = state.admin.adminTeams.find((item) => Number(item.id) === Number(id))
          if (team) {
            team.status = payload.action === 'DISSOLVE' ? 'DISSOLVED' : team.status
            team.intervention = payload.reason
          }
          logAction(state, `${payload.action === 'DISSOLVE' ? '强制解散' : '干预'}队伍 #${id}`, '组队监控')
          return state
        })
        return { success: true }
      }
    )
  },

  async getMerchants(params = {}) {
    return withFallback(
      async () => {
        const data = asPage(await request.get('/admin/merchants', { params }))
        return {
          ...data,
          records: (data.records || []).map((merchant) => ({
            ...merchant,
            coupons: Number(merchant.coupons ?? 0),
            redemptions: Number(merchant.redemptions ?? 0)
          }))
        }
      },
      () => {
        let list = adminState().merchants.slice()
        if (params.keyword) list = list.filter((item) => matchKeyword(item.name, params.keyword))
        return paginate(list, params.page, params.size)
      }
    )
  },

  async createMerchant(payload) {
    return withFallback(
      () => request.post('/admin/merchants', payload),
      () => {
        updateMockState((state) => {
          state.admin.merchants.unshift({ ...payload, id: Date.now(), coupons: 0, redemptions: 0 })
          logAction(state, `新增商家「${payload.name}」`, '商家管理')
          return state
        })
        return { success: true }
      }
    )
  },

  async updateMerchant(id, payload) {
    return withFallback(
      () => request.put(`/admin/merchants/${id}`, payload),
      () => {
        updateMockState((state) => {
          const index = state.admin.merchants.findIndex((item) => Number(item.id) === Number(id))
          if (index > -1) state.admin.merchants[index] = { ...state.admin.merchants[index], ...payload }
          logAction(state, `编辑商家「${payload.name || id}」`, '商家管理')
          return state
        })
        return { success: true }
      }
    )
  },

  async getCoupons(params = {}) {
    return withFallback(
      async () => {
        const data = asPage(await request.get('/admin/coupons', { params }))
        let records = (data.records || []).map(normalizeAdminCoupon)
        if (params.status) records = records.filter((coupon) => coupon.status === params.status)
        return { ...data, records, total: params.status ? records.length : data.total }
      },
      () => {
        let list = adminState().couponTemplates.slice()
        if (params.merchantId) {
          list = list.filter((item) => Number(item.merchantId) === Number(params.merchantId))
        }
        if (params.status) list = list.filter((item) => item.status === params.status)
        return paginate(list, params.page, params.size)
      }
    )
  },

  async createCoupon(payload) {
    return withFallback(
      () => request.post('/admin/coupons', buildCouponPayload(payload)),
      () => {
        updateMockState((state) => {
          const merchant = state.admin.merchants.find((item) => Number(item.id) === Number(payload.merchantId))
          state.admin.couponTemplates.unshift({
            ...payload,
            id: Date.now(),
            merchantName: merchant?.name || '未命名商家',
            claimed: 0,
            used: 0,
            status: payload.status || 'ACTIVE'
          })
          logAction(state, `新增券模板「${payload.title}」`, '券模板')
          return state
        })
        return { success: true }
      }
    )
  },

  async updateCoupon(id, payload) {
    return withFallback(
      () => request.put(`/admin/coupons/${id}`, buildCouponPayload(payload)),
      () => {
        updateMockState((state) => {
          const index = state.admin.couponTemplates.findIndex((item) => Number(item.id) === Number(id))
          if (index > -1) {
            state.admin.couponTemplates[index] = { ...state.admin.couponTemplates[index], ...payload }
          }
          logAction(state, `编辑券模板「${payload.title || id}」`, '券模板')
          return state
        })
        return { success: true }
      }
    )
  },

  async getSettlements(params = {}) {
    return withFallback(
      async () => {
        const data = asPage(await request.get('/admin/settlements', { params }))
        return { ...data, records: (data.records || []).map(normalizeSettlement) }
      },
      () => {
        let list = adminState().settlements.slice()
        if (params.merchantId) list = list.filter((item) => Number(item.merchantId) === Number(params.merchantId))
        if (params.status) list = list.filter((item) => item.status === params.status)
        return paginate(list, params.page, params.size)
      }
    )
  },

  async generateSettlement(payload) {
    return withFallback(
      () => request.post('/admin/settlements/generate', payload),
      () => {
        updateMockState((state) => {
          const merchant = state.admin.merchants.find((item) => Number(item.id) === Number(payload.merchantId))
          state.admin.settlements.unshift({
            id: `ST${Date.now().toString().slice(-9)}`,
            merchantId: Number(payload.merchantId),
            merchantName: merchant?.name || '未知商家',
            period: `${payload.start} ~ ${payload.end}`,
            orderCount: 0,
            gross: 0,
            commission: 0,
            payable: 0,
            status: 'PENDING',
            createdAt: new Date().toISOString()
          })
          logAction(state, `生成商家结算单（${merchant?.name || payload.merchantId}）`, '结算对账')
          return state
        })
        return { success: true }
      }
    )
  },

  async paySettlement(id) {
    return withFallback(
      () => request.put(`/admin/settlements/${id}/pay`),
      () => {
        updateMockState((state) => {
          const settlement = state.admin.settlements.find((item) => String(item.id) === String(id))
          if (settlement) settlement.status = 'SETTLED'
          logAction(state, `标记结算单 ${id} 已结算`, '结算对账')
          return state
        })
        return { success: true }
      }
    )
  },

  async getConfigs() {
    return withFallback(
      async () => normalizeConfigs(await request.get('/admin/configs')),
      () => normalizeConfigs(clone(adminState().configs))
    )
  },

  async saveConfigs(payload) {
    const backendPayload = {
      'recommend.cfWeight': String(payload.cfWeight),
      'recommend.interestWeight': String(payload.interestWeight),
      'recommend.distanceWeight': String(payload.distanceWeight),
      'recommend.hotWeight': String(payload.hotWeight),
      'recommend.candidateLimit': String(payload.candidateLimit),
      'recommend.coldStartThreshold': String(payload.coldStartThreshold)
    }
    return withFallback(
      () => request.put('/admin/configs', backendPayload),
      () => {
        updateMockState((state) => {
          state.admin.configs = { ...state.admin.configs, ...payload }
          logAction(state, '更新推荐算法权重配置', '算法配置')
          return state
        })
        return { success: true }
      }
    )
  },

  async getAuditLogs(params = {}) {
    return withFallback(
      async () => {
        const data = asPage(await request.get('/admin/audit-logs', { params }))
        return {
          ...data,
          records: (data.records || []).map((log) => ({
            ...log,
            operator: log.operator || log.operatorName || '管理员',
            role: log.role || 'ADMIN',
            module: log.module || log.targetType || '系统',
            action: log.action || log.detail || '操作',
            ip: log.ip || '127.0.0.1',
            createdAt: log.createdAt
          }))
        }
      },
      () => paginate(adminState().auditLogs, params.page, params.size)
    )
  }
}
