<script setup>
defineProps({
  variant: { type: String, default: 'cards' },
  count: { type: Number, default: 3 },
  text: { type: String, default: '正在铺开城市地图…' }
})
</script>

<template>
  <div class="page-loader" role="status" aria-live="polite">
    <div v-if="variant === 'page'" class="page-loader__page">
      <span class="page-loader__dot"></span>
      <p>{{ text }}</p>
    </div>
    <div v-else :class="['page-loader__grid', `page-loader__grid--${variant}`]">
      <div v-for="index in count" :key="index" class="page-loader__card">
        <div class="skeleton page-loader__image"></div>
        <div class="page-loader__lines">
          <div class="skeleton page-loader__line page-loader__line--title"></div>
          <div class="skeleton page-loader__line"></div>
          <div class="skeleton page-loader__line page-loader__line--short"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page-loader__page {
  display: flex;
  min-height: 360px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  color: var(--muted);
  font-size: 13px;
}

.page-loader__dot {
  width: 38px;
  height: 38px;
  border: 2px solid var(--line);
  border-top-color: var(--terracotta);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.page-loader__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}

.page-loader__card {
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--paper);
  box-shadow: var(--shadow-1);
}

.page-loader__image {
  height: 210px;
  border-radius: 0;
}

.page-loader__lines {
  padding: 20px;
}

.page-loader__line {
  height: 11px;
  margin-bottom: 11px;
  border-radius: 6px;
}

.page-loader__line--title {
  width: 67%;
  height: 18px;
}

.page-loader__line--short {
  width: 38%;
}

@media (max-width: 900px) {
  .page-loader__grid {
    grid-template-columns: 1fr;
  }
}
</style>
