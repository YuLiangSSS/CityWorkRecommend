<script setup>
import { computed } from 'vue'
import {
  TrendCharts,
  User,
  Guide,
  Flag,
  Ticket,
  Location,
  MagicStick,
  Star,
  Collection,
  ChatDotRound
} from '@element-plus/icons-vue'

const props = defineProps({
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  unit: { type: String, default: '' },
  delta: { type: String, default: '' },
  icon: { type: String, default: 'TrendCharts' },
  tone: { type: String, default: 'green' },
  caption: { type: String, default: '' },
  loading: { type: Boolean, default: false }
})

const iconMap = {
  users: User,
  route: Guide,
  team: Flag,
  ticket: Ticket,
  pin: Location,
  spark: MagicStick,
  star: Star,
  collection: Collection,
  post: ChatDotRound,
  chart: TrendCharts
}

const iconComponent = computed(() => iconMap[props.icon] || TrendCharts)
</script>

<template>
  <div class="stat-card" :class="`stat-card--${tone}`">
    <div class="stat-card__top">
      <span class="stat-card__label">{{ label }}</span>
      <span class="stat-card__icon">
        <component :is="iconComponent" />
      </span>
    </div>
    <div v-if="loading" class="skeleton stat-card__skeleton"></div>
    <div v-else class="stat-card__value">
      {{ value }}<small v-if="unit">{{ unit }}</small>
    </div>
    <div class="stat-card__foot">
      <span v-if="delta" class="stat-card__delta">{{ delta }}</span>
      <span v-if="caption" class="stat-card__caption">{{ caption }}</span>
    </div>
  </div>
</template>

<style scoped>
.stat-card {
  position: relative;
  min-height: 142px;
  overflow: hidden;
  padding: 22px;
  border: 1px solid rgba(210, 200, 181, 0.5);
  border-radius: var(--radius-md);
  background: var(--paper);
  box-shadow: var(--shadow-1);
}

.stat-card::after {
  position: absolute;
  right: -22px;
  bottom: -36px;
  width: 120px;
  height: 120px;
  border-radius: 50%;
  content: '';
  background: var(--stat-soft);
  opacity: 0.65;
}

.stat-card--green {
  --stat-color: var(--forest);
  --stat-soft: #e8efe9;
}

.stat-card--orange {
  --stat-color: var(--terracotta);
  --stat-soft: #f8e3d9;
}

.stat-card--gold {
  --stat-color: #a67d36;
  --stat-soft: #f4ebd5;
}

.stat-card--blue {
  --stat-color: #476f7d;
  --stat-soft: #e3ecee;
}

.stat-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-card__label {
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.04em;
}

.stat-card__icon {
  display: grid;
  width: 33px;
  height: 33px;
  place-items: center;
  border-radius: 50%;
  background: var(--stat-soft);
  color: var(--stat-color);
}

.stat-card__icon svg {
  width: 16px;
}

.stat-card__value {
  position: relative;
  z-index: 1;
  margin-top: 12px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 600;
  line-height: 1.15;
}

.stat-card__value small {
  margin-left: 4px;
  color: var(--muted);
  font-family: var(--font-body);
  font-size: 12px;
}

.stat-card__skeleton {
  width: 110px;
  height: 32px;
  margin-top: 12px;
}

.stat-card__foot {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: 7px;
  margin-top: 7px;
}

.stat-card__delta {
  color: var(--stat-color);
  font-size: 11px;
  font-weight: 650;
}

.stat-card__caption {
  overflow: hidden;
  color: var(--muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
