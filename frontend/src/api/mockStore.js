import {
  adminData,
  clone,
  comments,
  coupons,
  creditInfo,
  currentUser,
  footprintMap,
  notifications,
  posts,
  routes,
  teams
} from '@/data/mock'

const STORAGE_KEY = 'citywalk_demo_state_v1'

function seed() {
  return {
    routeFavorites: [2, 7],
    likedPostIds: [2],
    postLikes: Object.fromEntries(posts.map((p) => [p.id, p.likeCount])),
    posts: clone(posts),
    comments: clone(comments),
    teams: clone(teams),
    joinedTeamIds: [1, 2, 3],
    createdTeamIds: [],
    checkins: {},
    coupons: clone(coupons),
    claimedCouponIds: [1, 2, 3],
    user: clone(currentUser),
    credit: clone(creditInfo),
    notifications: clone(notifications),
    footprintMap: clone(footprintMap),
    admin: clone(adminData),
    membership: clone(currentUser.membership),
    deleted: false
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seed()
    const parsed = JSON.parse(raw)
    const defaults = seed()
    return { ...defaults, ...parsed, admin: { ...defaults.admin, ...(parsed.admin || {}) } }
  } catch {
    return seed()
  }
}

let state = load()

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Demo state is best-effort; storage restrictions must not block browsing.
  }
}

export function getMockState() {
  return state
}

export function updateMockState(updater) {
  const next = updater(state)
  state = next || state
  persist()
  return state
}

export function resetMockState() {
  state = seed()
  persist()
}

export function decorateRoute(route) {
  if (!route) return route
  const localFavorite = state.routeFavorites.includes(Number(route.id))
  const favorited = route.favorited === undefined ? localFavorite : Boolean(route.favorited)
  return {
    ...clone(route),
    favorited,
    favoriteCount: Number(route.favoriteCount || 0) + (localFavorite && route.favorited === undefined ? 1 : 0)
  }
}

export function getMockComments(postId) {
  return clone(state.comments[postId] || [])
}

export function getMockPost(postId) {
  return state.posts.find((post) => Number(post.id) === Number(postId))
}

export { routes as mockRoutes, teams as mockTeams, coupons as mockCoupons, currentUser as mockUser }
