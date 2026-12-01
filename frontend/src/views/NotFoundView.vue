<script setup>
import { useRouter } from 'vue-router'
const router = useRouter()
</script>

<template>
  <div class="not-found">
    <div class="not-found__number">404</div>
    <span class="eyebrow">Wrong turn</span>
    <h1>这个路口，<br /><em>暂时没有路。</em></h1>
    <p>也许是一时走错了方向。回到熟悉的街区，再重新出发。</p>
    <div class="not-found__actions">
      <button class="btn btn--accent" @click="router.push('/')">回到首页</button>
      <button class="btn btn--ghost" @click="router.push('/routes')">发现路线</button>
    </div>
    <div class="not-found__line"></div>
  </div>
</template>

<style scoped>
.not-found {
  position: relative;
  display: flex;
  min-height: 68vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 70px 24px;
  text-align: center;
}

.not-found__number {
  position: absolute;
  top: 50%;
  left: 50%;
  color: rgba(31, 78, 61, 0.05);
  font-family: var(--font-display);
  font-size: clamp(220px, 35vw, 520px);
  font-style: italic;
  line-height: 1;
  transform: translate(-50%, -56%);
  pointer-events: none;
}

.not-found h1 {
  position: relative;
  z-index: 1;
  margin-top: 11px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: clamp(38px, 5vw, 61px);
  font-weight: 500;
  line-height: 1.4;
}

.not-found h1 em {
  color: var(--terracotta);
  font-style: normal;
}

.not-found p {
  position: relative;
  z-index: 1;
  margin-top: 10px;
  color: var(--muted);
  font-size: 12px;
}

.not-found__actions {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 10px;
  margin-top: 25px;
}

.not-found__line {
  width: 80px;
  height: 1px;
  margin-top: 35px;
  background: linear-gradient(90deg, transparent, var(--terracotta), transparent);
}
</style>
