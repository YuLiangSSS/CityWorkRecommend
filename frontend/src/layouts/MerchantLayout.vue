<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { DataAnalysis, Ticket, Money, Shop, SwitchButton, ArrowLeft } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const mobileOpen = ref(false)

const menu = [
  { path: '/merchant/dashboard', label: '商家工作台', icon: DataAnalysis },
  { path: '/merchant/coupons', label: '优惠券管理', icon: Ticket },
  { path: '/merchant/settlements', label: '结算对账', icon: Money }
]

const currentLabel = computed(() => (menu.find((m) => route.path.startsWith(m.path)) || {}).label || '商家端')

watch(() => route.fullPath, () => { mobileOpen.value = false })

function logout() {
  auth.logoutAdmin()
  ElMessage.success('已退出商家端')
  router.replace('/merchant/login')
}
</script>

<template>
  <div class="merchant-shell">
    <aside class="merchant-side" :class="{ 'is-open': mobileOpen }">
      <RouterLink to="/merchant/dashboard" class="merchant-side__brand">
        <span class="merchant-side__seal">商</span>
        <div><strong>巷游商家端</strong><small>MERCHANT WORKBENCH</small></div>
      </RouterLink>
      <div class="merchant-side__tag">{{ auth.currentUser?.nickname || '合作商家' }}</div>
      <nav class="merchant-nav">
        <RouterLink v-for="item in menu" :key="item.path" :to="item.path" class="merchant-nav__item" :class="{ 'is-active': route.path.startsWith(item.path) }">
          <component :is="item.icon" /><span>{{ item.label }}</span>
        </RouterLink>
      </nav>
      <div class="merchant-side__foot">
        <RouterLink to="/" class="merchant-side__back"><ArrowLeft /> 返回用户端</RouterLink>
        <span>XIANGYOU · MERCHANT</span>
      </div>
    </aside>
    <div class="merchant-main">
      <header class="merchant-top">
        <div><span>巷游商家端</span><i>/</i><strong>{{ currentLabel }}</strong></div>
        <div class="merchant-top__right">
          <span class="merchant-role">{{ auth.roleLabel }}</span>
          <strong>{{ auth.currentUser?.nickname || '商家管理员' }}</strong>
          <button class="merchant-logout" title="退出登录" @click="logout"><SwitchButton /></button>
        </div>
      </header>
      <main class="merchant-content"><router-view /></main>
      <footer class="merchant-foot">巷游 CityWalk 商家端 · 数据仅用于毕业设计演示</footer>
    </div>
  </div>
</template>

<style scoped>
.merchant-shell { display: flex; min-height: 100vh; background: #f1eee5; }
.merchant-side { position: fixed; inset: 0 auto 0 0; display: flex; width: 228px; flex-direction: column; background: #173b2f; color: rgba(247,243,232,.72); }
.merchant-side__brand { display: flex; align-items: center; gap: 10px; height: 76px; padding: 0 22px; }
.merchant-side__seal { display: grid; width: 34px; height: 34px; place-items: center; border: 1px solid rgba(247,243,232,.4); border-radius: 50%; color: var(--ivory); font-family: var(--font-display); }
.merchant-side__brand div { display: flex; flex-direction: column; }
.merchant-side__brand strong { color: var(--ivory); font-size: 16px; letter-spacing: .08em; }
.merchant-side__brand small { font-size: 7px; letter-spacing: .12em; opacity: .4; }
.merchant-side__tag { margin: 10px 20px 20px; padding: 9px 12px; border-radius: 8px; background: rgba(255,255,255,.07); font-size: 12px; color: var(--gold); }
.merchant-nav { display: flex; flex-direction: column; gap: 4px; padding: 0 14px; }
.merchant-nav__item { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border-radius: 10px; font-size: 14px; color: rgba(247,243,232,.72); }
.merchant-nav__item svg { width: 16px; }
.merchant-nav__item.is-active, .merchant-nav__item:hover { background: rgba(247,243,232,.13); color: var(--ivory); }
.merchant-side__foot { margin-top: auto; padding: 22px; display: flex; flex-direction: column; gap: 12px; font-size: 11px; }
.merchant-side__back { display: flex; align-items: center; gap: 6px; color: rgba(247,243,232,.75); }
.merchant-side__back svg { width: 13px; }
.merchant-main { margin-left: 228px; min-width: 0; flex: 1; display: flex; flex-direction: column; }
.merchant-top { display: flex; align-items: center; justify-content: space-between; height: 60px; padding: 0 30px; border-bottom: 1px solid #e2dccd; background: #fbf8f0; font-size: 12px; color: #7d877f; }
.merchant-top i { margin: 0 8px; color: #b9b19f; font-style: normal; }
.merchant-top strong { color: var(--forest); font-size: 13px; }
.merchant-top__right { display: flex; align-items: center; gap: 10px; }
.merchant-role { padding: 4px 10px; border-radius: 999px; background: var(--gold-soft); color: #80682d; }
.merchant-logout { display: grid; width: 30px; height: 30px; place-items: center; border-radius: 50%; color: #7d877f; }
.merchant-logout svg { width: 15px; }
.merchant-content { flex: 1; padding: 28px 30px; }
.merchant-foot { padding: 16px 30px; border-top: 1px solid #e2dccd; color: #9a9c91; font-size: 11px; }
@media (max-width: 760px) { .merchant-side { display: none; } .merchant-main { margin-left: 0; } }
</style>
