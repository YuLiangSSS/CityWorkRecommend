<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  linkText: { type: String, default: '' },
  linkTo: { type: [String, Object], default: '' }
})
</script>

<template>
  <div class="section-head">
    <div>
      <span v-if="eyebrow" class="eyebrow">{{ eyebrow }}</span>
      <h2 class="section-title">{{ title }}</h2>
      <p v-if="subtitle" class="section-subtitle">{{ subtitle }}</p>
    </div>
    <RouterLink v-if="linkText && linkTo" :to="linkTo" class="text-link">
      {{ linkText }}
      <span aria-hidden="true">→</span>
    </RouterLink>
    <slot name="extra" />
  </div>
</template>
