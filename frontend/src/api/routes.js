import request from './request'
import { withFallback, matchKeyword, paginate } from './fallback'
import { clone, routes as fallbackRoutes } from '@/data/mock'
import { decorateRoute, getMockState, updateMockState } from './mockStore'

function parseMaybeJson(value) {
  if (typeof value !== 'string') return value
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}

const difficultyToKey = { 轻松: 'EASY', 适中: 'MODERATE', 中等: 'MODERATE', 进阶: 'HARD', 挑战: 'HARD' }

/** 后端演示数据与前端本地插画封面一一对应，保证 Web 卡片排版不与图片内文字重叠。 */
const LOCAL_COVERS = {
  1: '/covers/westlake.svg',
  2: '/covers/tianzifang.svg',
  3: '/covers/suzhoucreek.svg',
  4: '/covers/longjing.svg',
  5: '/covers/wukang.svg',
  6: '/covers/bund.svg',
  7: '/covers/nanshan.svg',
  8: '/covers/wetland.svg'
}

export function normalizeRoute(route) {
  if (!route) return route
  const spots = (parseMaybeJson(route.spots) || []).map((spot, index) => ({
    ...spot,
    order: Number(spot.order ?? spot.seqNo ?? index + 1),
    stayMinutes: Number(spot.stayMinutes ?? 15)
  }))
  const difficulty = route.difficulty || route.difficultyKey || 'EASY'
  const localCover = LOCAL_COVERS[Number(route.id)] || route.coverUrl
  return {
    ...route,
    coverUrl: localCover,
    distance: Number(route.distance ?? route.distanceKm ?? 0),
    duration: Number(route.duration ?? route.durationMinutes ?? route.durationMin ?? 0),
    calories: Number(route.calories ?? route.calorie ?? 0),
    difficulty,
    difficultyKey: route.difficultyKey || difficultyToKey[difficulty] || difficulty,
    tags: parseMaybeJson(route.tags) || [],
    images: localCover ? [localCover] : (parseMaybeJson(route.images) || []),
    spots,
    rating: Number(route.rating ?? 4.8),
    hot: Number(route.hot ?? route.hotScore ?? 0),
    favoriteCount: Number(route.favoriteCount ?? route.favorites ?? 0),
    viewCount: Number(route.viewCount ?? route.views ?? 0),
    checkinCount: Number(route.checkinCount ?? route.checkins ?? 0),
    favorited: Boolean(route.favorited ?? route.favorite)
  }
}

function routeList() {
  return fallbackRoutes.map((route) => decorateRoute(route))
}

function filterRoutes(params = {}) {
  let list = routeList()
  if (params.keyword) {
    list = list.filter((route) =>
      [route.title, route.subtitle, route.summary, route.city, route.district, ...(route.tags || [])]
        .join(' ')
        .toLowerCase()
        .includes(String(params.keyword).toLowerCase())
    )
  }
  if (params.city) list = list.filter((route) => route.city === params.city)
  if (params.distance) {
    const max = Number(params.distance)
    if (!Number.isNaN(max)) list = list.filter((route) => route.distance <= max)
  }
  if (params.duration) {
    const value = String(params.duration)
    list = list.filter((route) => {
      if (value === '0-60') return route.duration <= 60
      if (value === '60-120') return route.duration > 60 && route.duration <= 120
      if (value === '120+') return route.duration > 120
      return String(route.duration) === value
    })
  }
  if (params.difficulty) {
    const difficultyMap = { 轻松: 'EASY', 适中: 'MODERATE', 进阶: 'HARD' }
    const expected = difficultyMap[params.difficulty] || params.difficulty
    list = list.filter((route) => (route.difficultyKey || route.difficulty) === expected)
  }
  if (params.tag) list = list.filter((route) => (route.tags || []).includes(params.tag))
  return list
}

export const routesApi = {
  async getRecommend(params = {}) {
    return withFallback(
      async () => {
        const data = await request.get('/routes/recommend', { params })
        const raw = Array.isArray(data) ? data : data.records || []
        const records = raw.map((item) => {
          const base = item?.route ? normalizeRoute(item.route) : normalizeRoute(item)
          return {
            ...decorateRoute(base),
            reason: item?.reason || base.reason || '',
            matchedTags: item?.matchedTags || []
          }
        })
        return {
          records,
          total: data?.total ?? records.length,
          page: Number(data?.page ?? params.page ?? 1),
          size: Number(data?.size ?? params.size ?? records.length)
        }
      },
      () => {
        const list = routeList().filter((route) => route.recommended)
        return {
          records: list.slice(0, params.size || 4),
          total: list.length,
          page: Number(params.page) || 1,
          size: Number(params.size) || 4
        }
      }
    )
  },

  async getHot(limit = 6) {
    return withFallback(
      async () => {
        const data = await request.get('/routes/hot', { params: { limit } })
        const list = Array.isArray(data) ? data : data.records || []
        return list.map((item) => decorateRoute(normalizeRoute(item)))
      },
      () =>
        routeList()
          .sort((a, b) => b.hot - a.hot)
          .slice(0, limit)
    )
  },

  async search(params = {}) {
    return withFallback(
      async () => {
        const data = await request.get('/routes/search', { params })
        return {
          ...data,
          records: (data.records || []).map((item) => decorateRoute(normalizeRoute(item)))
        }
      },
      () => {
        const filtered = filterRoutes(params).sort((a, b) => b.hot - a.hot)
        const page = paginate(filtered, params.page, params.size)
        return { ...page, records: page.records.map(normalizeRoute) }
      }
    )
  },

  async getDetail(id, coords = {}) {
    return withFallback(
      async () => {
        const data = await request.get(`/routes/${id}`, { params: coords })
        return decorateRoute(normalizeRoute(data))
      },
      () => {
        const found = fallbackRoutes.find((route) => Number(route.id) === Number(id))
        if (!found) throw new Error('路线不存在或已下架')
        return normalizeRoute(decorateRoute(found))
      }
    )
  },

  async trackView(id) {
    try {
      await request.post(`/routes/${id}/view`)
    } catch {
      // Analytics is fire-and-forget; never block route browsing.
    }
  },

  async favorite(id) {
    return withFallback(
      () => request.post(`/routes/${id}/favorite`),
      () => {
        updateMockState((state) => {
          const routeId = Number(id)
          if (!state.routeFavorites.includes(routeId)) state.routeFavorites.push(routeId)
          return state
        })
        return { favorited: true }
      }
    )
  },

  async unfavorite(id) {
    return withFallback(
      () => request.delete(`/routes/${id}/favorite`),
      () => {
        updateMockState((state) => {
          state.routeFavorites = state.routeFavorites.filter((routeId) => routeId !== Number(id))
          return state
        })
        return { favorited: false }
      }
    )
  },

  async getFavorites(params = {}) {
    return withFallback(
      async () => {
        const data = await request.get('/routes/favorites', { params })
        return {
          ...data,
          records: (data.records || []).map((item) => normalizeRoute({ ...item, favorited: true }))
        }
      },
      () => {
        const favorites = routeList().filter((route) => route.favorited)
        return paginate(favorites, params.page, params.size)
      }
    )
  },

  async getSharePoster(id) {
    return withFallback(
      () => request.get(`/routes/${id}/share-poster`),
      () => {
        const route = fallbackRoutes.find((item) => Number(item.id) === Number(id))
        return {
          routeId: Number(id),
          title: route?.title || '巷游 CityWalk',
          subtitle: route?.subtitle || '在城市褶皱里散步',
          coverUrl: route?.coverUrl,
          qrCode: 'CITYWALK-MINI-CODE',
          shareUrl: `${window.location.origin}/routes/${id}`
        }
      }
    )
  },

  async getCheckinState(id) {
    return withFallback(
      async () => {
        const data = await request.get(`/routes/${id}/checkin-state`)
        const nested = data?.checkinState || data
        const checkedSpotIds = nested?.checkedSpotIds || (nested?.spots || []).filter((spot) => spot.checked).map((spot) => spot.spotId)
        return {
          ...nested,
          routeId: Number(id),
          checkedSpotIds: checkedSpotIds || [],
          checkedCount: nested?.checkedCount ?? nested?.checked ?? checkedSpotIds?.length ?? 0,
          total: nested?.total ?? nested?.spots?.length ?? 0
        }
      },
      () => {
        const state = getMockState()
        const values = state.checkins[Number(id)] || []
        return { routeId: Number(id), checkedSpotIds: values, checkedCount: values.length }
      }
    )
  }
}

export function getAllDemoRoutes() {
  return clone(fallbackRoutes)
}
