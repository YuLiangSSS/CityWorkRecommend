import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { title: '登录 · 巷游 CityWalk', guestOnly: true }
  },
  {
    path: '/',
    component: () => import('@/layouts/UserLayout.vue'),
    children: [
      {
        path: '',
        name: 'home',
        component: () => import('@/views/HomeView.vue'),
        meta: { title: '巷游 CityWalk · 在城市褶皱里散步' }
      },
      {
        path: 'routes',
        name: 'routes',
        component: () => import('@/views/RoutesView.vue'),
        meta: { title: '发现路线 · 巷游 CityWalk' }
      },
      {
        path: 'routes/custom',
        name: 'custom-route',
        component: () => import('@/views/CustomRouteView.vue'),
        meta: { title: 'VIP 自定义路线 · 巷游 CityWalk', requiresAuth: true }
      },
      {
        path: 'routes/:id',
        name: 'route-detail',
        component: () => import('@/views/RouteDetailView.vue'),
        meta: { title: '路线详情 · 巷游 CityWalk' }
      },
      {
        path: 'teams',
        name: 'teams',
        component: () => import('@/views/TeamsView.vue'),
        meta: { title: '组队大厅 · 巷游 CityWalk' }
      },
      {
        path: 'teams/create',
        name: 'team-create',
        component: () => import('@/views/TeamCreateView.vue'),
        meta: { title: '发起组队 · 巷游 CityWalk', requiresAuth: true }
      },
      {
        path: 'teams/:id/chat',
        name: 'team-chat',
        component: () => import('@/views/TeamChatView.vue'),
        meta: { title: '队伍群聊 · 巷游 CityWalk', requiresAuth: true }
      },
      {
        path: 'teams/:id',
        name: 'team-detail',
        component: () => import('@/views/TeamDetailView.vue'),
        meta: { title: '队伍详情 · 巷游 CityWalk' }
      },
      {
        path: 'community',
        name: 'community',
        component: () => import('@/views/CommunityView.vue'),
        meta: { title: '城市动态 · 巷游 CityWalk' }
      },
      {
        path: 'community/:id',
        name: 'post-detail',
        component: () => import('@/views/PostDetailView.vue'),
        meta: { title: '动态详情 · 巷游 CityWalk' }
      },
      {
        path: 'footprints',
        name: 'footprints',
        component: () => import('@/views/FootprintsView.vue'),
        meta: { title: '我的足迹 · 巷游 CityWalk', requiresAuth: true, hideTabbar: true }
      },
      {
        path: 'checkin/:routeId',
        name: 'checkin',
        component: () => import('@/views/CheckinView.vue'),
        meta: { title: '到点打卡 · 巷游 CityWalk', requiresAuth: true }
      },
      {
        path: 'profile',
        name: 'profile',
        component: () => import('@/views/ProfileView.vue'),
        meta: { title: '我的主页 · 巷游 CityWalk', requiresAuth: true }
      },
      {
        path: 'users/:id',
        name: 'user-profile',
        component: () => import('@/views/UserProfileView.vue'),
        meta: { title: '漫步者主页 · 巷游 CityWalk' }
      },
      {
        path: 'coupons',
        name: 'coupons',
        component: () => import('@/views/CouponsView.vue'),
        meta: { title: '我的券包 · 巷游 CityWalk', requiresAuth: true }
      },
      {
        path: 'membership',
        name: 'membership',
        component: () => import('@/views/MembershipView.vue'),
        meta: { title: '巷游会员 · 巷游 CityWalk', requiresAuth: true }
      },
      {
        path: ':pathMatch(.*)*',
        name: 'not-found',
        component: () => import('@/views/NotFoundView.vue'),
        meta: { title: '页面未找到 · 巷游 CityWalk' }
      }
    ]
  },
  {
    path: '/admin/login',
    name: 'admin-login',
    component: () => import('@/admin/AdminLoginView.vue'),
    meta: { title: '管理后台登录 · 巷游 CityWalk', guestOnly: true }
  },
  {
    path: '/merchant/login',
    name: 'merchant-login',
    component: () => import('@/merchant/MerchantLoginView.vue'),
    meta: { title: '商家端登录 · 巷游 CityWalk', guestOnly: true }
  },
  {
    path: '/merchant',
    component: () => import('@/layouts/MerchantLayout.vue'),
    meta: { requiresMerchant: true },
    children: [
      { path: '', redirect: '/merchant/dashboard' },
      { path: 'dashboard', name: 'merchant-dashboard', component: () => import('@/merchant/MerchantDashboardView.vue'), meta: { title: '商家工作台 · 巷游 CityWalk' } },
      { path: 'coupons', name: 'merchant-coupons', component: () => import('@/merchant/MerchantCouponsView.vue'), meta: { title: '我的优惠券 · 商家端' } },
      { path: 'settlements', name: 'merchant-settlements', component: () => import('@/merchant/MerchantSettlementsView.vue'), meta: { title: '结算对账 · 商家端' } }
    ]
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAdmin: true },
    children: [
      { path: '', redirect: '/admin/dashboard' },
      {
        path: 'dashboard',
        name: 'admin-dashboard',
        component: () => import('@/admin/DashboardView.vue'),
        meta: { title: '数据大屏 · 巷游管理后台' }
      },
      {
        path: 'users',
        name: 'admin-users',
        component: () => import('@/admin/UsersView.vue'),
        meta: { title: '用户管理 · 巷游管理后台', roles: ['ADMIN', 'OPERATOR'] }
      },
      {
        path: 'posts',
        name: 'admin-posts',
        component: () => import('@/admin/ContentReviewView.vue'),
        meta: { title: '内容审核 · 巷游管理后台', roles: ['ADMIN', 'AUDITOR'] }
      },
      {
        path: 'reports',
        name: 'admin-reports',
        component: () => import('@/admin/ReportsView.vue'),
        meta: { title: '举报工单 · 巷游管理后台', roles: ['ADMIN', 'AUDITOR'] }
      },
      {
        path: 'routes',
        name: 'admin-routes',
        component: () => import('@/admin/AdminRoutesView.vue'),
        meta: { title: '官方路线库 · 巷游管理后台', roles: ['ADMIN', 'OPERATOR'] }
      },
      {
        path: 'teams',
        name: 'admin-teams',
        component: () => import('@/admin/AdminTeamsView.vue'),
        meta: { title: '组队监控 · 巷游管理后台', roles: ['ADMIN', 'OPERATOR', 'AUDITOR'] }
      },
      {
        path: 'merchants',
        name: 'admin-merchants',
        component: () => import('@/admin/MerchantsView.vue'),
        meta: { title: '商家管理 · 巷游管理后台', roles: ['ADMIN', 'OPERATOR'] }
      },
      {
        path: 'coupons',
        name: 'admin-coupons',
        component: () => import('@/admin/AdminCouponsView.vue'),
        meta: { title: '券模板 · 巷游管理后台', roles: ['ADMIN', 'OPERATOR'] }
      },
      {
        path: 'settlements',
        name: 'admin-settlements',
        component: () => import('@/admin/SettlementsView.vue'),
        meta: { title: '结算对账 · 巷游管理后台', roles: ['ADMIN', 'OPERATOR'] }
      },
      {
        path: 'algorithm',
        name: 'admin-algorithm',
        component: () => import('@/admin/AlgorithmView.vue'),
        meta: { title: '算法配置 · 巷游管理后台', roles: ['ADMIN'] }
      },
      {
        path: 'permissions',
        name: 'admin-permissions',
        component: () => import('@/admin/PermissionsView.vue'),
        meta: { title: '权限与审计 · 巷游管理后台', roles: ['ADMIN', 'OPERATOR', 'AUDITOR'] }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0 }
  }
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  await auth.restore()
  document.title = to.meta.title || '巷游 CityWalk'

  if (to.meta.guestOnly && to.path === '/login' && auth.isLoggedIn && !auth.isAdmin && !auth.isMerchant) {
    return to.query.redirect || '/'
  }
  if (to.meta.guestOnly && to.path === '/admin/login' && auth.isAdmin) {
    return to.query.redirect || '/admin/dashboard'
  }
  if (to.meta.guestOnly && to.path === '/merchant/login' && auth.isMerchant) {
    return to.query.redirect || '/merchant/dashboard'
  }

  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  if (to.meta.requiresAdmin) {
    if (!auth.isAdmin) {
      return { path: '/admin/login', query: { redirect: to.fullPath } }
    }
    if (to.meta.roles && !to.meta.roles.includes(auth.role)) {
      return '/admin/dashboard'
    }
  }
  if (to.meta.requiresMerchant && !auth.isMerchant) {
    return { path: '/merchant/login', query: { redirect: to.fullPath } }
  }

  return true
})

router.afterEach(() => {
  window.scrollTo({ top: 0, behavior: 'instant' })
})

export default router
