<script setup>
import { computed } from 'vue'
import { Clock, Location, Star, View } from '@element-plus/icons-vue'
import SmartImage from './SmartImage.vue'
import { difficultyText, formatDistance, formatDuration, formatNumber } from '@/utils/format'

const props = defineProps({
  route: { type: Object, required: true },
  showReason: { type: Boolean, default: false },
  rank: { type: Number, default: 0 },
  compact: { type: Boolean, default: false }
})

const difficultyClass = computed(() => {
  const key = props.route.difficultyKey || props.route.difficulty
  if (key === 'HARD' || key === '进阶') return 'is-hard'
  if (key === 'MODERATE' || key === '适中') return 'is-moderate'
  return 'is-easy'
})
</script>

<template>
  <RouterLink :to="`/routes/${route.id}`" class="route-card" :class="{ 'route-card--compact': compact }">
    <div class="route-card__media">
      <SmartImage :src="route.coverUrl" :alt="route.title" :seed="route.id" />
      <div class="route-card__shade"></div>
      <span v-if="rank" class="route-card__rank">0{{ rank }}</span>
      <span v-if="route.city" class="route-card__city">{{ route.city }}</span>
      <span class="route-card__difficulty" :class="difficultyClass">
        {{ difficultyText(route.difficultyKey || route.difficulty) }}
      </span>
    </div>
    <div class="route-card__body">
      <div v-if="showReason && route.reason" class="route-card__reason">
        <span class="route-card__reason-spark">✦</span>
        {{ route.reason }}
      </div>
      <h3>{{ route.title }}</h3>
      <p class="route-card__subtitle">{{ route.subtitle || route.summary }}</p>
      <div class="route-card__tags">
        <span v-for="tag in (route.tags || []).slice(0, 3)" :key="tag" class="chip chip--outline">{{ tag }}</span>
      </div>
      <div class="route-card__meta">
        <span><Location />{{ formatDistance(route.distance) }}</span>
        <span><Clock />{{ formatDuration(route.duration) }}</span>
        <span class="route-card__rating"><Star />{{ route.rating || '4.8' }}</span>
        <span class="route-card__views"><View />{{ formatNumber(route.viewCount) }}</span>
      </div>
    </div>
  </RouterLink>
</template>

<style scoped>
.route-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(210, 200, 181, 0.45);
  border-radius: var(--radius-md);
  background: var(--paper);
  box-shadow: var(--shadow-1);
  transition: transform 0.4s var(--ease), box-shadow 0.4s var(--ease), border-color 0.3s ease;
}

.route-card:hover {
  border-color: rgba(95, 136, 116, 0.5);
  box-shadow: var(--shadow-2);
  transform: translateY(-6px);
}

.route-card__media {
  position: relative;
  height: 218px;
  overflow: hidden;
}

.route-card__media :deep(.smart-image),
.route-card__media :deep(img) {
  height: 100%;
}

.route-card:hover .route-card__media :deep(img) {
  transform: scale(1.04);
}

.route-card__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(15, 40, 31, 0.05) 45%, rgba(15, 40, 31, 0.46));
  pointer-events: none;
}

.route-card__city,
.route-card__difficulty {
  position: absolute;
  z-index: 2;
  top: 16px;
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 650;
  backdrop-filter: blur(8px);
}

.route-card__city {
  left: 16px;
  background: rgba(247, 243, 232, 0.86);
  color: var(--forest-deep);
  letter-spacing: 0.07em;
}

.route-card__difficulty {
  right: 16px;
  background: rgba(31, 78, 61, 0.76);
  color: #f7f3e8;
}

.route-card__difficulty.is-moderate {
  background: rgba(201, 167, 93, 0.9);
  color: #2c2a20;
}

.route-card__difficulty.is-hard {
  background: rgba(230, 106, 60, 0.9);
}

.route-card__rank {
  position: absolute;
  z-index: 2;
  right: 18px;
  bottom: 8px;
  color: rgba(255, 253, 247, 0.9);
  font-family: var(--font-display);
  font-size: 46px;
  font-style: italic;
  font-weight: 400;
  line-height: 1;
  text-shadow: 0 2px 10px rgba(20, 40, 30, 0.2);
}

.route-card__body {
  display: flex;
  min-height: 210px;
  flex: 1;
  flex-direction: column;
  padding: 20px 21px 18px;
}

.route-card__reason {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: -6px 0 10px;
  color: var(--terracotta);
  font-size: 10.5px;
  font-weight: 650;
  letter-spacing: 0.02em;
}

.route-card__reason-spark {
  font-size: 13px;
}

.route-card h3 {
  overflow: hidden;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.route-card__subtitle {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 5px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.route-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 13px;
}

.route-card__tags .chip {
  padding: 4px 9px;
  font-size: 10px;
}

.route-card__meta {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-top: auto;
  padding-top: 16px;
  border-top: 1px dashed var(--line);
  color: var(--muted);
  font-size: 11px;
}

.route-card__meta span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.route-card__meta svg {
  width: 12px;
  height: 12px;
}

.route-card__rating {
  color: var(--gold);
}

.route-card__views {
  margin-left: auto;
}

.route-card--compact {
  flex-direction: row;
  border-radius: var(--radius-sm);
}

.route-card--compact .route-card__media {
  width: 140px;
  height: auto;
  flex: 0 0 140px;
}

.route-card--compact .route-card__body {
  min-height: 0;
  padding: 14px;
}

.route-card--compact h3 {
  font-size: 16px;
}

.route-card--compact .route-card__subtitle,
.route-card--compact .route-card__tags,
.route-card--compact .route-card__views {
  display: none;
}

.route-card--compact .route-card__meta {
  gap: 8px;
  margin-top: 8px;
  padding-top: 8px;
  font-size: 10px;
}

@media (max-width: 520px) {
  .route-card__media {
    height: 208px;
  }
  .route-card--compact .route-card__media {
    width: 112px;
    flex-basis: 112px;
  }
  .route-card--compact .route-card__body {
    padding: 12px;
  }
}
</style>
