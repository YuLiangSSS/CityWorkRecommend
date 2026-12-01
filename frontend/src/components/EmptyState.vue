<script setup>
defineProps({
  title: { type: String, default: '这里还没有内容' },
  description: { type: String, default: '换个条件试试，或去别处走走。' },
  actionText: { type: String, default: '' },
  icon: { type: String, default: 'walk' },
  compact: { type: Boolean, default: false }
})
defineEmits(['action'])
</script>

<template>
  <div class="empty-state" :class="{ 'empty-state--compact': compact }">
    <div class="empty-state__illustration">
      <svg v-if="icon === 'walk'" viewBox="0 0 160 120" aria-hidden="true">
        <circle cx="126" cy="26" r="16" fill="#EFE7D4" />
        <path d="M8 92c28-24 52-12 77-32 23-19 42-16 67-3" fill="none" stroke="#D7CCB6" stroke-width="2" stroke-dasharray="2 7" />
        <path d="M54 89c5-20 14-35 25-47" fill="none" stroke="#1F4E3D" stroke-width="5" stroke-linecap="round" />
        <path d="M79 42c-6 3-11 7-15 13M79 42c5 2 9 6 11 11M65 66l-15 14M75 64l15 19" stroke="#1F4E3D" stroke-width="5" stroke-linecap="round" />
        <circle cx="80" cy="31" r="8" fill="#1F4E3D" />
        <circle cx="59" cy="90" r="5" fill="#E66A3C" />
      </svg>
      <svg v-else viewBox="0 0 160 120" aria-hidden="true">
        <rect x="30" y="28" width="100" height="72" rx="10" fill="#F3EDDF" stroke="#D8CCB6" />
        <path d="M47 53h66M47 68h48M47 83h32" stroke="#C9BEA8" stroke-width="3" stroke-linecap="round" />
      </svg>
    </div>
    <h3>{{ title }}</h3>
    <p>{{ description }}</p>
    <button v-if="actionText" class="btn btn--sm btn--ghost" @click="$emit('action')">
      {{ actionText }}
    </button>
  </div>
</template>

<style scoped>
.empty-state {
  display: flex;
  min-height: 300px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 42px 24px;
  text-align: center;
}

.empty-state--compact {
  min-height: 190px;
  padding: 24px;
}

.empty-state__illustration {
  width: 130px;
  margin-bottom: 12px;
}

.empty-state h3 {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 600;
}

.empty-state p {
  max-width: 380px;
  margin: 6px 0 18px;
  color: var(--muted);
  font-size: 13px;
}
</style>
