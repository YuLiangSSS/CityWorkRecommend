<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { House, Compass, ChatDotRound, User, Place } from '@element-plus/icons-vue'

const route = useRoute()

const items = [
  { label: '首页', path: '/', key: 'home', icon: House },
  { label: '路线', path: '/routes', key: 'routes', icon: Compass },
  { label: '组队', path: '/teams', key: 'teams', icon: Place },
  { label: '社区', path: '/community', key: 'community', icon: ChatDotRound },
  { label: '我的', path: '/profile', key: 'profile', icon: User }
]

const activeKey = computed(() => {
  const name = String(route.name || '')
  if (name === 'route-detail') return 'routes'
  if (name.startsWith('team')) return 'teams'
  if (name === 'post-detail') return 'community'
  if (['profile', 'coupons', 'membership', 'footprints'].includes(name)) return 'profile'
  return items.find((item) => item.path === route.path)?.key || ''
})
</script>

<template>
  <nav class="mobile-tabbar" aria-label="移动端导航">
    <RouterLink
      v-for="item in items"
      :key="item.path"
      :to="item.path"
      class="mobile-tabbar__item"
      :class="{ 'is-active': activeKey === item.key }"
    >
      <span class="mobile-tabbar__icon"><component :is="item.icon" /></span>
      <span>{{ item.label }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.mobile-tabbar {
  position: fixed;
  z-index: var(--z-mobile-nav);
  right: 12px;
  bottom: max(12px, env(safe-area-inset-bottom));
  left: 12px;
  display: none;
  height: 62px;
  align-items: center;
  justify-content: space-around;
  padding: 0 8px;
  border: 1px solid rgba(210, 200, 181, 0.58);
  border-radius: 22px;
  background: rgba(255, 253, 247, 0.94);
  box-shadow: 0 12px 40px rgba(23, 44, 34, 0.16);
  backdrop-filter: blur(20px);
}

.mobile-tabbar__item {
  position: relative;
  display: flex;
  min-width: 52px;
  height: 50px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  border-radius: 16px;
  color: var(--muted);
  font-size: 9px;
  transition: color 0.2s ease, background 0.2s ease;
}

.mobile-tabbar__icon {
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  transition: transform 0.3s var(--ease);
}

.mobile-tabbar__icon svg {
  width: 20px;
  height: 20px;
}

.mobile-tabbar__item.is-active {
  color: var(--forest);
  font-weight: 650;
}

.mobile-tabbar__item.is-active .mobile-tabbar__icon {
  border-radius: 50%;
  background: var(--forest-soft);
  transform: translateY(-2px);
}

.mobile-tabbar__item.is-active::after {
  position: absolute;
  bottom: 3px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  content: '';
  background: var(--terracotta);
}

@media (max-width: 768px) {
  .mobile-tabbar {
    display: flex;
  }
}
</style>
