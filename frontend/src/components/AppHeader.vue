<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Bell,
  ArrowDown,
  Compass,
  Search,
  Tickets,
  User,
  SwitchButton,
  Setting,
  Shop,
  Menu
} from '@element-plus/icons-vue'
import SmartImage from './SmartImage.vue'
import EmptyState from './EmptyState.vue'
import { useAuthStore } from '@/stores/auth'
import { usersApi } from '@/api/users'
import { relativeTime } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const scrolled = ref(false)
const mobileOpen = ref(false)
const notificationsOpen = ref(false)
const notifications = ref([])
const unreadCount = ref(0)
const loadingNotifications = ref(false)

const navs = [
  { label: '首页', path: '/', key: 'home' },
  { label: '发现路线', path: '/routes', key: 'routes' },
  { label: '组队大厅', path: '/teams', key: 'teams' },
  { label: '城市动态', path: '/community', key: 'community' },
  { label: '我的足迹', path: '/footprints', key: 'footprints' }
]

const displayUser = computed(() => auth.currentUser || {})
const activeKey = computed(() => {
  const name = String(route.name || '')
  if (name === 'route-detail') return 'routes'
  if (name.startsWith('team')) return 'teams'
  if (name === 'post-detail') return 'community'
  if (['profile', 'coupons', 'membership'].includes(name)) return 'profile'
  return route.path === '/' ? 'home' : navs.find((nav) => route.path.startsWith(nav.path) && nav.path !== '/')?.key
})

function onScroll() {
  scrolled.value = window.scrollY > 12
}

async function loadUnread() {
  if (!auth.isLoggedIn) return
  try {
    const count = await usersApi.getUnreadCount()
    unreadCount.value = typeof count === 'object' ? count.count || count.unreadCount || 0 : count
  } catch {
    unreadCount.value = 0
  }
}

async function openNotifications() {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  notificationsOpen.value = true
  loadingNotifications.value = true
  try {
    const data = await usersApi.getNotifications()
    notifications.value = data.records || data || []
  } finally {
    loadingNotifications.value = false
  }
}

async function markAllRead() {
  await usersApi.readAllNotifications()
  unreadCount.value = 0
  notifications.value.forEach((item) => {
    item.read = true
  })
}

async function handleNotification(item) {
  if (!item.read) {
    await usersApi.readNotification(item.id)
    item.read = true
    unreadCount.value = Math.max(0, unreadCount.value - 1)
  }
}

async function handleCommand(command) {
  mobileOpen.value = false
  if (command === 'logout') {
    await auth.logout()
    ElMessage.success('已退出登录，期待下次一起散步')
    router.push('/')
    return
  }
  if (command === 'admin') {
    router.push('/admin/dashboard')
    return
  }
  router.push(command)
}

function goLogin() {
  router.push({ path: '/login', query: { redirect: route.fullPath } })
}

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  }
)

watch(
  () => auth.isLoggedIn,
  () => loadUnread()
)

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  loadUnread()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <header class="app-header" :class="{ 'is-scrolled': scrolled }">
    <div class="app-header__inner">
      <RouterLink to="/" class="brand" aria-label="巷游 CityWalk 首页">
        <span class="brand__seal">
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <path d="M9 25c6-2 8-8 11-15 2 6 4 10 10 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
            <circle cx="9" cy="25" r="2.4" fill="#E66A3C" />
            <circle cx="29" cy="22" r="2.4" fill="#E66A3C" />
          </svg>
        </span>
        <span class="brand__text">
          <strong>巷游</strong>
          <small>CITYWALK</small>
        </span>
      </RouterLink>

      <nav class="app-header__nav" aria-label="主导航">
        <RouterLink
          v-for="nav in navs"
          :key="nav.path"
          :to="nav.path"
          class="app-header__nav-link"
          :class="{ 'is-active': activeKey === nav.key }"
        >
          {{ nav.label }}
        </RouterLink>
      </nav>

      <div class="app-header__actions">
        <RouterLink to="/routes" class="app-header__search" aria-label="搜索路线">
          <Search />
          <span>搜一段路</span>
        </RouterLink>

        <button
          class="app-header__icon"
          aria-label="消息通知"
          :class="{ 'has-dot': unreadCount > 0 }"
          @click="openNotifications"
        >
          <Bell />
        </button>

        <template v-if="auth.isLoggedIn">
          <el-dropdown trigger="click" @command="handleCommand">
            <button class="app-header__user">
              <SmartImage
                :src="displayUser.avatar"
                :alt="displayUser.nickname || '巷游用户'"
                :seed="displayUser.nickname"
                type="avatar"
                class="app-header__avatar"
              />
              <span class="app-header__user-name">{{ displayUser.nickname || '巷游用户' }}</span>
              <ArrowDown class="app-header__arrow" />
            </button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="/profile" :icon="User">个人主页</el-dropdown-item>
                <el-dropdown-item command="/footprints" :icon="Compass">我的足迹</el-dropdown-item>
                <el-dropdown-item command="/coupons" :icon="Tickets">我的券包</el-dropdown-item>
                <el-dropdown-item v-if="auth.isAdmin" command="/admin/dashboard" :icon="Setting" divided>管理后台</el-dropdown-item>
                <el-dropdown-item v-if="auth.isMerchant" command="/merchant/dashboard" :icon="Shop" divided>商家工作台</el-dropdown-item>
                <el-dropdown-item command="logout" :icon="SwitchButton" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
        <button v-else class="app-header__login" @click="goLogin">登录 / 加入</button>

        <button class="app-header__menu mobile-only" aria-label="打开菜单" @click="mobileOpen = true">
          <Menu />
        </button>
      </div>
    </div>

    <el-drawer v-model="mobileOpen" direction="rtl" size="82%" :with-header="false" class="mobile-menu-drawer">
      <div class="mobile-menu">
        <div class="mobile-menu__brand">
          <span class="brand__seal">
            <svg viewBox="0 0 36 36" aria-hidden="true">
              <path d="M9 25c6-2 8-8 11-15 2 6 4 10 10 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
            </svg>
          </span>
          <div><strong>巷游</strong><small>CITYWALK</small></div>
        </div>
        <nav>
          <RouterLink v-for="nav in navs" :key="nav.path" :to="nav.path">{{ nav.label }}<span>→</span></RouterLink>
          <RouterLink to="/profile">我的主页<span>→</span></RouterLink>
          <RouterLink v-if="auth.isAdmin" to="/admin/dashboard">管理后台<span>→</span></RouterLink>
          <RouterLink v-if="auth.isMerchant" to="/merchant/dashboard">商家工作台<span>→</span></RouterLink>
        </nav>
        <button v-if="auth.isLoggedIn" class="btn btn--ghost btn--block" @click="handleCommand('logout')">退出登录</button>
        <button v-else class="btn btn--block" @click="goLogin">登录 / 加入</button>
        <p class="mobile-menu__slogan">在城市褶皱里，走出一条自己的路。</p>
      </div>
    </el-drawer>

    <el-drawer v-model="notificationsOpen" direction="rtl" size="420px" title="站内信" class="notification-drawer">
      <div v-loading="loadingNotifications" class="notification-panel">
        <div class="notification-panel__head">
          <span>共 {{ notifications.length }} 条消息</span>
          <button class="text-link" @click="markAllRead">全部已读</button>
        </div>
        <div v-if="notifications.length" class="notification-list">
          <button
            v-for="item in notifications"
            :key="item.id"
            class="notification-item"
            :class="{ 'is-unread': !item.read }"
            @click="handleNotification(item)"
          >
            <span class="notification-item__dot"></span>
            <span class="notification-item__content">
              <strong>{{ item.title }}</strong>
              <span>{{ item.content }}</span>
              <small>{{ relativeTime(item.createdAt) }}</small>
            </span>
          </button>
        </div>
        <EmptyState v-else title="没有新消息" description="去走一段路，故事会自己找上门。" compact />
      </div>
    </el-drawer>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  z-index: var(--z-header);
  top: 0;
  height: var(--header-height);
  border-bottom: 1px solid transparent;
  background: rgba(247, 243, 232, 0.72);
  transition: background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease;
  backdrop-filter: blur(18px);
}

.app-header.is-scrolled {
  border-color: rgba(210, 200, 181, 0.55);
  background: rgba(247, 243, 232, 0.94);
  box-shadow: 0 6px 30px rgba(30, 54, 43, 0.06);
}

.app-header__inner {
  display: flex;
  width: min(1380px, calc(100% - 64px));
  height: 100%;
  align-items: center;
  gap: 40px;
  margin: 0 auto;
}

.brand {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 10px;
}

.brand__seal {
  display: grid;
  width: 39px;
  height: 39px;
  place-items: center;
  border: 1px solid var(--forest);
  border-radius: 50%;
  color: var(--forest);
}

.brand__seal svg {
  width: 31px;
  height: 31px;
}

.brand__text {
  display: flex;
  flex-direction: column;
  line-height: 1;
}

.brand__text strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.2em;
}

.brand__text small {
  margin-top: 4px;
  color: var(--terracotta);
  font-size: 6.5px;
  font-weight: 700;
  letter-spacing: 0.36em;
}

.app-header__nav {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 30px;
}

.app-header__nav-link {
  position: relative;
  padding: 12px 0;
  color: var(--ink-soft);
  font-size: 12.5px;
  font-weight: 550;
  letter-spacing: 0.02em;
  transition: color 0.2s ease;
}

.app-header__nav-link::after {
  position: absolute;
  right: 50%;
  bottom: 4px;
  left: 50%;
  height: 1.5px;
  content: '';
  background: var(--terracotta);
  transition: right 0.3s var(--ease), left 0.3s var(--ease);
}

.app-header__nav-link:hover,
.app-header__nav-link.is-active {
  color: var(--forest-deep);
}

.app-header__nav-link.is-active {
  font-weight: 700;
}

.app-header__nav-link.is-active::after {
  right: 0;
  left: 0;
}

.app-header__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 13px;
}

.app-header__search {
  display: flex;
  height: 35px;
  align-items: center;
  gap: 7px;
  padding: 0 13px;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--muted);
  font-size: 10.5px;
  transition: border-color 0.2s ease, color 0.2s ease;
}

.app-header__search:hover {
  border-color: var(--forest-3);
  color: var(--forest);
}

.app-header__search svg {
  width: 13px;
}

.app-header__icon {
  position: relative;
  display: grid;
  width: 36px;
  height: 36px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--forest);
  cursor: pointer;
}

.app-header__icon:hover {
  background: var(--forest-soft);
}

.app-header__icon svg {
  width: 17px;
}

.app-header__icon.has-dot::after {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 6px;
  height: 6px;
  border: 1.5px solid var(--ivory);
  border-radius: 50%;
  content: '';
  background: var(--terracotta);
}

.app-header__user {
  display: flex;
  height: 42px;
  align-items: center;
  gap: 8px;
  padding: 4px 7px 4px 4px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
  cursor: pointer;
  transition: border-color 0.2s ease;
}

.app-header__user:hover {
  border-color: var(--forest-3);
}

.app-header__avatar {
  width: 32px;
  height: 32px;
  font-size: 12px;
}

.app-header__user-name {
  max-width: 72px;
  overflow: hidden;
  color: var(--ink);
  font-size: 11px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-header__arrow {
  width: 10px;
  color: var(--muted);
}

.app-header__login {
  min-height: 37px;
  padding: 0 18px;
  border: 1px solid var(--forest);
  border-radius: 999px;
  background: transparent;
  color: var(--forest);
  font-size: 11px;
  font-weight: 650;
  cursor: pointer;
  transition: all 0.25s ease;
}

.app-header__login:hover {
  background: var(--forest);
  color: var(--paper);
}

.app-header__menu {
  display: grid;
  width: 36px;
  height: 36px;
  padding: 0;
  place-items: center;
  border: 0;
  background: transparent;
  color: var(--forest);
}

.app-header__menu svg {
  width: 20px;
}

.mobile-menu {
  display: flex;
  min-height: calc(100vh - 40px);
  flex-direction: column;
  padding: 18px 6px;
}

.mobile-menu__brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 32px;
}

.mobile-menu__brand div {
  display: flex;
  flex-direction: column;
}

.mobile-menu__brand strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 24px;
  letter-spacing: 0.15em;
}

.mobile-menu__brand small {
  color: var(--terracotta);
  font-size: 7px;
  letter-spacing: 0.3em;
}

.mobile-menu nav {
  display: flex;
  flex-direction: column;
}

.mobile-menu nav a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 17px 2px;
  border-bottom: 1px solid var(--line);
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 19px;
}

.mobile-menu nav a span {
  color: var(--terracotta);
  font-family: var(--font-body);
  font-size: 14px;
}

.mobile-menu .btn {
  margin-top: 30px;
}

.mobile-menu__slogan {
  margin-top: auto;
  padding-top: 30px;
  color: var(--muted);
  font-family: var(--font-display);
  font-size: 13px;
  text-align: center;
}

.notification-panel {
  min-height: 260px;
}

.notification-panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  color: var(--muted);
  font-size: 12px;
}

.notification-panel__head .text-link {
  border: 0;
  background: transparent;
  cursor: pointer;
}

.notification-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.notification-item {
  display: flex;
  width: 100%;
  align-items: flex-start;
  gap: 11px;
  padding: 15px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  background: var(--paper);
  text-align: left;
  cursor: pointer;
}

.notification-item.is-unread {
  border-color: rgba(31, 78, 61, 0.22);
  background: #f5f8f2;
}

.notification-item__dot {
  width: 6px;
  height: 6px;
  flex: 0 0 auto;
  margin-top: 7px;
  border-radius: 50%;
  background: var(--line-dark);
}

.notification-item.is-unread .notification-item__dot {
  background: var(--terracotta);
}

.notification-item__content {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 3px;
}

.notification-item__content strong {
  color: var(--ink);
  font-size: 12px;
}

.notification-item__content span {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.6;
}

.notification-item__content small {
  color: var(--forest-3);
  font-size: 9px;
}

:deep(.mobile-menu-drawer .el-drawer__body),
:deep(.notification-drawer .el-drawer__body) {
  padding: 24px;
}

@media (max-width: 1024px) {
  .app-header__inner {
    width: calc(100% - 40px);
    gap: 24px;
  }
  .app-header__nav {
    gap: 20px;
  }
  .app-header__search span,
  .app-header__user-name {
    display: none;
  }
  .app-header__search {
    width: 35px;
    justify-content: center;
    padding: 0;
  }
}

@media (max-width: 768px) {
  .app-header {
    height: 62px;
  }
  .app-header__inner {
    width: calc(100% - 30px);
    gap: 10px;
  }
  .app-header__nav,
  .app-header__search,
  .app-header__user-name,
  .app-header__arrow {
    display: none;
  }
  .app-header__actions {
    margin-left: auto;
    gap: 5px;
  }
  .app-header__user {
    border: 0;
    background: transparent;
  }
  .app-header__avatar {
    width: 31px;
    height: 31px;
  }
  .app-header__icon {
    width: 34px;
    height: 34px;
  }
  .brand__seal {
    width: 34px;
    height: 34px;
  }
  .brand__text strong {
    font-size: 18px;
  }
  .app-header__login {
    height: 33px;
    min-height: 33px;
    padding: 0 13px;
    font-size: 10px;
  }
}
</style>
