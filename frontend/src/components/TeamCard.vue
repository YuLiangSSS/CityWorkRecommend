<script setup>
import { computed } from 'vue'
import { Calendar, Location, UserFilled } from '@element-plus/icons-vue'
import SmartImage from './SmartImage.vue'
import { formatDate, statusText } from '@/utils/format'

const props = defineProps({
  team: { type: Object, required: true }
})

const occupancy = computed(() => {
  const max = Number(props.team.maxMembers) || 1
  return Math.min(100, Math.round(((props.team.currentMembers || 0) / max) * 100))
})

const statusClass = computed(
  () =>
    ({
      RECRUITING: 'is-recruiting',
      FULL: 'is-full',
      ONGOING: 'is-ongoing',
      FINISHED: 'is-finished',
      DISSOLVED: 'is-finished'
    })[props.team.status] || 'is-recruiting'
)
</script>

<template>
  <RouterLink :to="`/teams/${team.id}`" class="team-card">
    <div class="team-card__media">
      <SmartImage :src="team.routeCover" :alt="team.routeTitle" :seed="team.routeId" />
      <div class="team-card__shade"></div>
      <span class="team-card__status" :class="statusClass">
        <i></i>{{ statusText(team.status) }}
      </span>
      <div class="team-card__route">
        <span>正在走</span>
        <strong>{{ team.routeTitle }}</strong>
      </div>
    </div>
    <div class="team-card__body">
      <h3>{{ team.title }}</h3>
      <p class="team-card__desc">{{ team.description }}</p>
      <div class="team-card__info">
        <span><Calendar />{{ formatDate(team.startTime, true) }}</span>
        <span><Location />{{ team.meetingPoint }}</span>
      </div>
      <div class="team-card__progress">
        <div class="team-card__progress-label">
          <span><UserFilled />{{ team.currentMembers }}/{{ team.maxMembers }} 人</span>
          <span>{{ team.currentMembers >= team.maxMembers ? '已满员' : `还差 ${team.maxMembers - team.currentMembers} 人` }}</span>
        </div>
        <div class="team-card__bar"><span :style="{ width: `${occupancy}%` }"></span></div>
      </div>
      <div class="team-card__footer">
        <div class="team-card__leader">
          <SmartImage :src="team.leaderAvatar" :alt="team.leaderName" :seed="team.leaderName" type="avatar" class="team-card__avatar" />
          <div>
            <span class="team-card__leader-name">{{ team.leaderName }}</span>
            <span class="team-card__credit">信用 {{ team.leaderCredit }} · 队长</span>
          </div>
        </div>
        <span class="team-card__join">查看队伍 <b>→</b></span>
      </div>
    </div>
  </RouterLink>
</template>

<style scoped>
.team-card {
  display: flex;
  overflow: hidden;
  flex-direction: column;
  border: 1px solid rgba(210, 200, 181, 0.5);
  border-radius: var(--radius-md);
  background: var(--paper);
  box-shadow: var(--shadow-1);
  transition: transform 0.4s var(--ease), box-shadow 0.4s var(--ease);
}

.team-card:hover {
  box-shadow: var(--shadow-2);
  transform: translateY(-5px);
}

.team-card__media {
  position: relative;
  height: 168px;
}

.team-card__media :deep(.smart-image),
.team-card__media :deep(img) {
  height: 100%;
}

.team-card__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(12, 34, 26, 0.06) 20%, rgba(12, 34, 26, 0.75));
}

.team-card__status {
  position: absolute;
  z-index: 1;
  top: 15px;
  right: 15px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(247, 243, 232, 0.9);
  color: var(--forest);
  font-size: 10px;
  font-weight: 650;
  backdrop-filter: blur(6px);
}

.team-card__status i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.team-card__status.is-ongoing {
  color: var(--terracotta);
}

.team-card__status.is-finished {
  color: var(--muted);
}

.team-card__route {
  position: absolute;
  right: 17px;
  bottom: 13px;
  left: 17px;
  display: flex;
  flex-direction: column;
  color: #fffdf7;
}

.team-card__route span {
  font-size: 9px;
  letter-spacing: 0.16em;
  opacity: 0.75;
}

.team-card__route strong {
  overflow: hidden;
  margin-top: 2px;
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.team-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 18px;
}

.team-card__body h3 {
  overflow: hidden;
  color: var(--forest-deep);
  font-size: 16px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.team-card__desc {
  display: -webkit-box;
  overflow: hidden;
  height: 40px;
  margin-top: 6px;
  color: var(--muted);
  font-size: 11.5px;
  line-height: 1.7;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.team-card__info {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 13px;
  color: var(--ink-soft);
  font-size: 11px;
}

.team-card__info span {
  display: flex;
  align-items: center;
  gap: 6px;
}

.team-card__info svg {
  width: 12px;
  color: var(--terracotta);
}

.team-card__progress {
  margin-top: 14px;
}

.team-card__progress-label {
  display: flex;
  justify-content: space-between;
  color: var(--muted);
  font-size: 10px;
}

.team-card__progress-label span {
  display: flex;
  align-items: center;
  gap: 3px;
}

.team-card__progress-label svg {
  width: 11px;
}

.team-card__bar {
  height: 4px;
  margin-top: 6px;
  overflow: hidden;
  border-radius: 999px;
  background: #eee8db;
}

.team-card__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--forest), var(--forest-3));
}

.team-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 15px;
  padding-top: 13px;
  border-top: 1px dashed var(--line);
}

.team-card__leader {
  display: flex;
  align-items: center;
  gap: 8px;
}

.team-card__avatar {
  width: 29px;
  height: 29px;
  font-size: 12px;
}

.team-card__leader-name {
  display: block;
  color: var(--ink);
  font-size: 11px;
  font-weight: 650;
  line-height: 1.3;
}

.team-card__credit {
  display: block;
  color: var(--muted);
  font-size: 9px;
  line-height: 1.4;
}

.team-card__join {
  color: var(--forest);
  font-size: 10px;
  font-weight: 650;
}

.team-card__join b {
  color: var(--terracotta);
}
</style>
