<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import MobileTabbar from '@/components/MobileTabbar.vue'

const route = useRoute()
const hideFooter = computed(() => ['team-chat', 'checkin'].includes(String(route.name)))
</script>

<template>
  <div class="user-layout">
    <AppHeader />
    <main class="user-layout__main">
      <router-view />
    </main>
    <footer v-if="!hideFooter" class="site-footer">
      <div class="site-footer__inner">
        <div class="site-footer__brand">
          <div class="site-footer__mark">巷游</div>
          <div>
            <strong>CITYWALK</strong>
            <p>在城市褶皱里，走出一条自己的路。</p>
          </div>
        </div>
        <div class="site-footer__links">
          <RouterLink to="/routes">发现路线</RouterLink>
          <RouterLink to="/teams">结伴同行</RouterLink>
          <RouterLink to="/community">城市现场</RouterLink>
          <RouterLink to="/login">加入巷游</RouterLink>
        </div>
        <div class="site-footer__meta">
          <span>全国 · 城市漫步</span>
          <span>© 2026 巷游 CityWalk</span>
          <span>把日常走成风景</span>
        </div>
      </div>
    </footer>
    <MobileTabbar />
  </div>
</template>

<style scoped>
.user-layout {
  min-height: 100vh;
}

.user-layout__main {
  min-height: 60vh;
}

.site-footer {
  position: relative;
  overflow: hidden;
  padding: 58px 0 44px;
  background: var(--forest-deep);
  color: rgba(247, 243, 232, 0.76);
}

.site-footer::after {
  position: absolute;
  top: -180px;
  right: -80px;
  width: 420px;
  height: 420px;
  border: 1px solid rgba(247, 243, 232, 0.08);
  border-radius: 50%;
  content: '';
}

.site-footer__inner {
  position: relative;
  z-index: 1;
  display: flex;
  width: min(var(--content), calc(100% - 64px));
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 40px;
  margin: 0 auto;
}

.site-footer__brand {
  display: flex;
  align-items: center;
  gap: 15px;
}

.site-footer__mark {
  display: grid;
  width: 52px;
  height: 52px;
  place-items: center;
  border: 1px solid rgba(247, 243, 232, 0.4);
  border-radius: 50%;
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 15px;
  letter-spacing: 0.08em;
}

.site-footer__brand strong {
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 21px;
  letter-spacing: 0.24em;
}

.site-footer__brand p {
  margin-top: 3px;
  color: rgba(247, 243, 232, 0.48);
  font-family: var(--font-display);
  font-size: 12px;
}

.site-footer__links {
  display: flex;
  flex-wrap: wrap;
  gap: 28px;
  padding-top: 14px;
  color: rgba(247, 243, 232, 0.7);
  font-size: 12px;
}

.site-footer__links a:hover {
  color: var(--ivory);
}

.site-footer__meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  padding-top: 12px;
  color: rgba(247, 243, 232, 0.36);
  font-size: 10px;
  letter-spacing: 0.08em;
}

@media (max-width: 768px) {
  .site-footer {
    padding: 40px 0 calc(var(--mobile-tab-height) + 40px);
  }
  .site-footer__inner {
    width: calc(100% - 36px);
    flex-direction: column;
    gap: 25px;
  }
  .site-footer__links {
    gap: 20px;
  }
  .site-footer__meta {
    align-items: flex-start;
  }
}
</style>
