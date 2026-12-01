<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  DataAnalysis,
  User,
  ChatLineSquare,
  Warning,
  Guide,
  Flag,
  Shop,
  Ticket,
  Money,
  Setting,
  Lock,
  Fold,
  Expand,
  ArrowLeft,
  SwitchButton,
  Menu
} from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const collapsed = ref(false)
const mobileOpen = ref(false)

const menuGroups = [
  {
    label: '概览',
    items: [{ path: '/admin/dashboard', label: '数据大屏', icon: DataAnalysis, roles: ['ADMIN', 'OPERATOR', 'AUDITOR'] }]
  },
  {
    label: '内容与用户',
    items: [
      { path: '/admin/users', label: '用户管理', icon: User, roles: ['ADMIN', 'OPERATOR'] },
      { path: '/admin/posts', label: '内容审核', icon: ChatLineSquare, roles: ['ADMIN', 'AUDITOR'] },
      { path: '/admin/reports', label: '举报工单', icon: Warning, roles: ['ADMIN', 'AUDITOR'] }
    ]
  },
  {
    label: '城市运营',
    items: [
      { path: '/admin/routes', label: '官方路线库', icon: Guide, roles: ['ADMIN', 'OPERATOR'] },
      { path: '/admin/teams', label: '组队监控', icon: Flag, roles: ['ADMIN', 'OPERATOR', 'AUDITOR'] },
      { path: '/admin/merchants', label: '商家管理', icon: Shop, roles: ['ADMIN', 'OPERATOR'] },
      { path: '/admin/coupons', label: '券模板', icon: Ticket, roles: ['ADMIN', 'OPERATOR'] },
      { path: '/admin/settlements', label: '结算对账', icon: Money, roles: ['ADMIN', 'OPERATOR'] }
    ]
  },
  {
    label: '系统',
    items: [
      { path: '/admin/algorithm', label: '算法配置', icon: Setting, roles: ['ADMIN'] },
      { path: '/admin/permissions', label: '权限与审计', icon: Lock, roles: ['ADMIN', 'OPERATOR', 'AUDITOR'] }
    ]
  }
]

const visibleGroups = computed(() =>
  menuGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.roles.includes(auth.role))
    }))
    .filter((group) => group.items.length)
)

const currentMenu = computed(() => {
  for (const group of menuGroups) {
    const item = group.items.find((entry) => route.path.startsWith(entry.path))
    if (item) return item
  }
  return { label: '管理后台' }
})

const roleTheme = computed(
  () => ({ ADMIN: 'root', OPERATOR: 'ops', AUDITOR: 'audit' })[auth.role] || 'ops'
)

watch(
  () => route.fullPath,
  () => {
    mobileOpen.value = false
  }
)

async function logout() {
  auth.logoutAdmin()
  ElMessage.success('已退出管理后台')
  router.replace('/admin/login')
}
</script>

<template>
  <div class="admin-shell" :class="{ 'is-collapsed': collapsed }">
    <aside class="admin-sidebar" :class="{ 'is-open': mobileOpen }">
      <div class="admin-sidebar__top">
        <RouterLink to="/admin/dashboard" class="admin-brand">
          <span class="admin-brand__seal">巷</span>
          <div>
            <strong>巷游</strong>
            <small>CITYWALK · ADMIN</small>
          </div>
        </RouterLink>
        <button class="admin-sidebar__collapse" @click="collapsed = !collapsed">
          <Expand v-if="collapsed" /><Fold v-else />
        </button>
      </div>

      <div class="admin-sidebar__tag">城市运营工作台</div>

      <nav class="admin-nav">
        <div v-for="group in visibleGroups" :key="group.label" class="admin-nav__group">
          <span class="admin-nav__label">{{ group.label }}</span>
          <RouterLink
            v-for="item in group.items"
            :key="item.path"
            :to="item.path"
            class="admin-nav__item"
            :class="{ 'is-active': route.path.startsWith(item.path) }"
          >
            <component :is="item.icon" />
            <span>{{ item.label }}</span>
            <i v-if="route.path.startsWith(item.path)"></i>
          </RouterLink>
        </div>
      </nav>

      <div class="admin-sidebar__foot">
        <RouterLink to="/" class="admin-sidebar__back"><ArrowLeft /> 返回用户端</RouterLink>
        <div class="admin-sidebar__version">XIANG YOU CONTROL ROOM · v1.0</div>
      </div>
    </aside>

    <div v-if="mobileOpen" class="admin-overlay" @click="mobileOpen = false"></div>

    <div class="admin-main">
      <header class="admin-topbar">
        <div class="admin-topbar__left">
          <button class="admin-topbar__menu" @click="mobileOpen = true"><Menu /></button>
          <div class="admin-breadcrumb">
            <span>巷游管理后台</span>
            <i>/</i>
            <strong>{{ currentMenu.label }}</strong>
          </div>
        </div>
        <div class="admin-topbar__right">
          <span class="admin-topbar__date">{{ formatDate(new Date()) }}</span>
          <span class="admin-role" :class="`admin-role--${roleTheme}`">{{ auth.roleLabel }}</span>
          <div class="admin-user">
            <span class="admin-user__avatar">{{ (auth.currentUser?.nickname || '管').slice(0, 1) }}</span>
            <div><strong>{{ auth.currentUser?.nickname || '管理员' }}</strong><small>{{ auth.currentUser?.username || 'admin' }}</small></div>
          </div>
          <button class="admin-topbar__logout" title="退出登录" @click="logout"><SwitchButton /></button>
        </div>
      </header>
      <main class="admin-content">
        <router-view />
      </main>
      <footer class="admin-footer">
        <span>巷游 CityWalk 管理后台</span>
        <span>数据仅用于本地毕业设计演示</span>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.admin-shell {
  --sidebar-width: 238px;
  display: flex;
  min-height: 100vh;
  background: #f1eee5;
}

.admin-shell.is-collapsed {
  --sidebar-width: 82px;
}

.admin-sidebar {
  position: fixed;
  z-index: 120;
  top: 0;
  bottom: 0;
  left: 0;
  display: flex;
  width: var(--sidebar-width);
  flex-direction: column;
  overflow: hidden;
  background:
    radial-gradient(circle at 0% 0%, rgba(201, 167, 93, 0.12), transparent 35%),
    #183d30;
  color: rgba(247, 243, 232, 0.7);
  transition: width 0.3s var(--ease);
}

.admin-sidebar::after {
  position: absolute;
  right: -140px;
  bottom: 60px;
  width: 340px;
  height: 340px;
  border: 1px solid rgba(247, 243, 232, 0.05);
  border-radius: 50%;
  content: '';
  pointer-events: none;
}

.admin-sidebar__top {
  display: flex;
  height: 78px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.admin-brand {
  display: flex;
  align-items: center;
  gap: 9px;
  white-space: nowrap;
}

.admin-brand__seal {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid rgba(247, 243, 232, 0.38);
  border-radius: 50%;
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 14px;
}

.admin-brand div {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.admin-brand strong {
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 18px;
  letter-spacing: 0.18em;
}

.admin-brand small {
  color: rgba(247, 243, 232, 0.35);
  font-size: 6px;
  letter-spacing: 0.12em;
}

.admin-sidebar__collapse {
  display: grid;
  width: 26px;
  height: 26px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 6px;
  background: rgba(247, 243, 232, 0.07);
  color: rgba(247, 243, 232, 0.6);
  cursor: pointer;
}

.admin-sidebar__collapse svg {
  width: 13px;
}

.admin-sidebar__tag {
  margin: 0 20px 15px;
  padding: 6px 10px;
  border: 1px solid rgba(201, 167, 93, 0.22);
  border-radius: 7px;
  color: #b99a62;
  font-size: 7px;
  letter-spacing: 0.12em;
  white-space: nowrap;
}

.admin-nav {
  flex: 1;
  overflow-y: auto;
  padding: 0 12px;
  scrollbar-width: none;
}

.admin-nav::-webkit-scrollbar {
  display: none;
}

.admin-nav__group {
  margin-bottom: 14px;
}

.admin-nav__label {
  display: block;
  padding: 0 10px 5px;
  color: rgba(247, 243, 232, 0.26);
  font-size: 7px;
  letter-spacing: 0.15em;
  white-space: nowrap;
}

.admin-nav__item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 39px;
  margin-bottom: 2px;
  padding: 0 10px;
  border-radius: 8px;
  color: rgba(247, 243, 232, 0.55);
  font-size: 10px;
  white-space: nowrap;
  transition: background 0.2s ease, color 0.2s ease;
}

.admin-nav__item:hover {
  background: rgba(247, 243, 232, 0.06);
  color: var(--ivory);
}

.admin-nav__item.is-active {
  background: rgba(247, 243, 232, 0.12);
  color: var(--ivory);
}

.admin-nav__item svg {
  width: 15px;
  height: 15px;
  flex: 0 0 auto;
  opacity: 0.72;
}

.admin-nav__item.is-active svg {
  color: #d4b473;
  opacity: 1;
}

.admin-nav__item i {
  position: absolute;
  right: -12px;
  width: 3px;
  height: 18px;
  border-radius: 3px 0 0 3px;
  background: #d4b473;
}

.admin-sidebar__foot {
  padding: 15px 20px;
}

.admin-sidebar__back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: rgba(247, 243, 232, 0.5);
  font-size: 8px;
  white-space: nowrap;
}

.admin-sidebar__back:hover {
  color: var(--ivory);
}

.admin-sidebar__back svg {
  width: 11px;
}

.admin-sidebar__version {
  margin-top: 17px;
  color: rgba(247, 243, 232, 0.16);
  font-size: 5.5px;
  letter-spacing: 0.1em;
  white-space: nowrap;
}

.admin-shell.is-collapsed .admin-brand div,
.admin-shell.is-collapsed .admin-sidebar__tag,
.admin-shell.is-collapsed .admin-nav__label,
.admin-shell.is-collapsed .admin-nav__item span,
.admin-shell.is-collapsed .admin-sidebar__collapse,
.admin-shell.is-collapsed .admin-sidebar__back,
.admin-shell.is-collapsed .admin-sidebar__version {
  display: none;
}

.admin-shell.is-collapsed .admin-sidebar__top {
  justify-content: center;
  padding: 0;
}

.admin-shell.is-collapsed .admin-nav {
  padding: 0 13px;
}

.admin-shell.is-collapsed .admin-nav__item {
  justify-content: center;
  padding: 0;
}

.admin-shell.is-collapsed .admin-nav__item svg {
  width: 17px;
  height: 17px;
}

.admin-main {
  display: flex;
  width: calc(100% - var(--sidebar-width));
  min-height: 100vh;
  flex-direction: column;
  margin-left: var(--sidebar-width);
  transition: width 0.3s var(--ease), margin-left 0.3s var(--ease);
}

.admin-topbar {
  position: sticky;
  z-index: 50;
  top: 0;
  display: flex;
  height: 68px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  padding: 0 28px;
  border-bottom: 1px solid #e1dbce;
  background: rgba(248, 245, 237, 0.9);
  backdrop-filter: blur(14px);
}

.admin-topbar__left,
.admin-topbar__right {
  display: flex;
  align-items: center;
  gap: 14px;
}

.admin-topbar__menu {
  display: none;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--forest);
}

.admin-topbar__menu svg {
  width: 19px;
}

.admin-breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #98a09a;
  font-size: 9px;
}

.admin-breadcrumb i {
  color: #c9c0b0;
  font-style: normal;
}

.admin-breadcrumb strong {
  color: var(--forest);
  font-weight: 600;
}

.admin-topbar__date {
  color: #9ca49d;
  font-size: 8px;
}

.admin-role {
  padding: 3px 8px;
  border-radius: 99px;
  font-size: 7px;
  font-weight: 650;
  letter-spacing: 0.03em;
}

.admin-role--root {
  background: #f2e7ce;
  color: #96712d;
}

.admin-role--ops {
  background: #e0ece5;
  color: var(--forest);
}

.admin-role--audit {
  background: #f5e2d8;
  color: #a8522e;
}

.admin-user {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-left: 13px;
  border-left: 1px solid #ddd6c8;
}

.admin-user__avatar {
  display: grid;
  width: 31px;
  height: 31px;
  place-items: center;
  border-radius: 50%;
  background: linear-gradient(135deg, #b4c6b6, var(--forest));
  color: white;
  font-family: var(--font-display);
  font-size: 12px;
}

.admin-user div {
  display: flex;
  flex-direction: column;
}

.admin-user strong {
  color: var(--ink);
  font-size: 9px;
}

.admin-user small {
  color: var(--muted);
  font-size: 7px;
}

.admin-topbar__logout {
  display: grid;
  width: 31px;
  height: 31px;
  padding: 0;
  place-items: center;
  border: 1px solid #ded8ca;
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.admin-topbar__logout:hover {
  border-color: var(--terracotta);
  color: var(--terracotta);
}

.admin-topbar__logout svg {
  width: 13px;
}

.admin-content {
  width: 100%;
  flex: 1;
  padding: 25px 28px 35px;
}

.admin-footer {
  display: flex;
  justify-content: space-between;
  padding: 0 28px 20px;
  color: #b2aaa0;
  font-size: 7px;
  letter-spacing: 0.04em;
}

.admin-overlay {
  display: none;
}

@media (max-width: 1000px) {
  .admin-shell {
    --sidebar-width: 82px;
  }
  .admin-sidebar .admin-brand div,
  .admin-sidebar .admin-sidebar__tag,
  .admin-sidebar .admin-nav__label,
  .admin-sidebar .admin-nav__item span,
  .admin-sidebar .admin-sidebar__collapse,
  .admin-sidebar .admin-sidebar__back,
  .admin-sidebar .admin-sidebar__version {
    display: none;
  }
  .admin-sidebar__top {
    justify-content: center;
    padding: 0;
  }
  .admin-nav {
    padding: 0 13px;
  }
  .admin-nav__item {
    justify-content: center;
    padding: 0;
  }
}

@media (max-width: 768px) {
  .admin-shell {
    --sidebar-width: 0px;
    display: block;
  }
  .admin-sidebar {
    width: 238px;
    transform: translateX(-100%);
    transition: transform 0.3s var(--ease);
  }
  .admin-sidebar.is-open {
    transform: translateX(0);
  }
  .admin-sidebar .admin-brand div,
  .admin-sidebar .admin-sidebar__tag,
  .admin-sidebar .admin-nav__label,
  .admin-sidebar .admin-nav__item span,
  .admin-sidebar .admin-sidebar__collapse,
  .admin-sidebar .admin-sidebar__back,
  .admin-sidebar .admin-sidebar__version {
    display: block;
  }
  .admin-sidebar__top {
    justify-content: space-between;
    padding: 0 20px;
  }
  .admin-nav {
    padding: 0 12px;
  }
  .admin-nav__item {
    justify-content: flex-start;
    padding: 0 10px;
  }
  .admin-main {
    width: 100%;
    margin-left: 0;
  }
  .admin-overlay {
    position: fixed;
    z-index: 110;
    inset: 0;
    display: block;
    background: rgba(16, 39, 29, 0.38);
    backdrop-filter: blur(2px);
  }
  .admin-topbar {
    height: 59px;
    padding: 0 14px;
  }
  .admin-topbar__menu {
    display: block;
  }
  .admin-topbar__date,
  .admin-role,
  .admin-user div,
  .admin-breadcrumb span,
  .admin-breadcrumb i {
    display: none;
  }
  .admin-user {
    padding-left: 0;
    border-left: 0;
  }
  .admin-content {
    padding: 17px 13px 25px;
  }
  .admin-footer {
    padding: 0 15px 18px;
  }
  .admin-footer span:last-child {
    display: none;
  }
}
</style>
