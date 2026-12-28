<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  description: { type: String, default: '' }
})
</script>

<template>
  <header class="admin-page-header">
    <div>
      <span v-if="eyebrow" class="admin-page-header__eyebrow">{{ eyebrow }}</span>
      <h1>{{ title }}</h1>
      <p v-if="description">{{ description }}</p>
    </div>
    <div class="admin-page-header__actions">
      <slot />
    </div>
  </header>
</template>

<style scoped>
.admin-page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 26px;
}

.admin-page-header__eyebrow {
  color: #8f682c;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.17em;
  text-transform: uppercase;
}

.admin-page-header h1 {
  margin-top: 6px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 36px;
  font-weight: 600;
  line-height: 1.25;
}

.admin-page-header p {
  margin-top: 6px;
  color: var(--muted);
  font-size: 15px;
}

.admin-page-header__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 9px;
}

@media (max-width: 768px) {
  .admin-page-header {
    display: block;
    margin-bottom: 18px;
  }
  .admin-page-header h1 {
    font-size: 30px;
  }
  .admin-page-header__actions {
    margin-top: 13px;
    flex-wrap: wrap;
  }
}
</style>
