import request from './request'
import { withFallback } from './fallback'
import { clone, routes } from '@/data/mock'
import { getMockState, updateMockState } from './mockStore'

export const checkinsApi = {
  async create(payload) {
    return withFallback(
      () => request.post('/checkins', payload),
      () => {
        let success = false
        updateMockState((state) => {
          const key = Number(payload.routeId)
          state.checkins[key] = state.checkins[key] || []
          if (!state.checkins[key].includes(Number(payload.spotId))) {
            state.checkins[key].push(Number(payload.spotId))
          }
          success = true
          return state
        })
        return { success, checkedAt: new Date().toISOString() }
      }
    )
  },

  async my(params = {}) {
    return withFallback(
      () => request.get('/checkins/my', { params }),
      () => {
        const state = getMockState()
        return Object.entries(state.checkins).flatMap(([routeId, spotIds]) =>
          spotIds.map((spotId) => {
            const route = routes.find((item) => Number(item.id) === Number(routeId))
            const spot = route?.spots.find((item) => Number(item.id) === Number(spotId))
            return {
              routeId: Number(routeId),
              routeTitle: route?.title,
              spotId,
              spotName: spot?.name,
              checkedAt: new Date().toISOString()
            }
          })
        )
      }
    )
  },

  async footprintsMap(userId) {
    return withFallback(
      async () => {
        const data = await request.get('/footprints/map', { params: { userId } })
        const routeMeta = {}
        ;(data.routes || []).forEach((route) => {
          routeMeta[route.routeId] = route
        })
        const colors = ['#1F4E3D', '#E66A3C', '#5F8874', '#C9A75D', '#496B7A']
        const points = (data.points || []).map((point, index) => {
          const route = routeMeta[point.routeId] || {}
          return {
            ...point,
            routeTitle: point.routeTitle || route.title || '城市漫步',
            coverUrl: point.coverUrl || route.coverUrl || '',
            date: point.date || String(point.checkedAt || '').slice(0, 10),
            color: point.color || colors[Object.keys(routeMeta).indexOf(String(point.routeId)) % colors.length] || colors[index % colors.length]
          }
        })
        const routeIds = [...new Set(points.map((point) => point.routeId))]
        const totalKm = (data.routes || []).reduce((total, route) => {
          const items = route.points || []
          let distance = 0
          for (let i = 1; i < items.length; i += 1) {
            const a = items[i - 1]
            const b = items[i]
            const dLat = ((b.lat - a.lat) * Math.PI) / 180
            const dLng = ((b.lng - a.lng) * Math.PI) / 180
            const value = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
            distance += 6371 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
          }
          return total + distance
        }, 0)
        return {
          ...data,
          points,
          routes: data.routes || [],
          stats: data.stats || {
            totalSpots: Number(data.total ?? points.length),
            totalRoutes: routeIds.length,
            totalKm: Math.max(0.1, Math.round(totalKm * 10) / 10),
            totalDays: new Set(points.map((point) => point.date)).size
          }
        }
      },
      () => {
        const state = getMockState()
        return clone(state.footprintMap)
      }
    )
  },

  async routeProgress(routeId) {
    return withFallback(
      async () => {
        const data = await request.get(`/checkins/route/${routeId}/progress`)
        const checkedSpotIds = data.checkedSpotIds || (data.spots || []).filter((spot) => spot.checked).map((spot) => spot.spotId)
        return {
          ...data,
          routeId: Number(routeId),
          total: data.total ?? data.spots?.length ?? 0,
          checkedCount: data.checkedCount ?? data.checked ?? checkedSpotIds.length,
          checkedSpotIds,
          percent:
            data.percent ??
            Math.round((checkedSpotIds.length / Math.max(1, data.total ?? data.spots?.length ?? 1)) * 100)
        }
      },
      () => {
        const route = routes.find((item) => Number(item.id) === Number(routeId))
        const checkedSpotIds = getMockState().checkins[Number(routeId)] || []
        return {
          routeId: Number(routeId),
          total: route?.spots?.length || 0,
          checkedCount: checkedSpotIds.length,
          checkedSpotIds,
          percent: route?.spots?.length
            ? Math.round((checkedSpotIds.length / route.spots.length) * 100)
            : 0
        }
      }
    )
  }
}
