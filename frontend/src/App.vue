<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const auth = useAuthStore()

function onUnauthorized() {
  auth.handleUnauthorized()
  const current = router.currentRoute.value
  if (current.meta.requiresAuth) {
    router.replace({ path: '/login', query: { redirect: current.fullPath } })
  } else if (current.path.startsWith('/admin')) {
    router.replace({ path: '/admin/login', query: { redirect: current.fullPath } })
  }
}

onMounted(() => {
  window.addEventListener('citywalk:unauthorized', onUnauthorized)
  auth.restore()
})

onBeforeUnmount(() => {
  window.removeEventListener('citywalk:unauthorized', onUnauthorized)
})
</script>

<template>
  <router-view v-slot="{ Component, route }">
    <transition name="page" mode="out-in">
      <component :is="Component" :key="route.path" />
    </transition>
  </router-view>
</template>
