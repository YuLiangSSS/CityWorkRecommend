<script setup>
import { computed, ref, watch } from 'vue'
import { initials } from '@/utils/format'
import { resolveAssetUrl } from '@/utils/assets'

const props = defineProps({
  src: { type: String, default: '' },
  alt: { type: String, default: '' },
  seed: { type: [String, Number], default: 0 },
  type: { type: String, default: 'cover' },
  ratio: { type: String, default: '' }
})

const failed = ref(false)
watch(
  () => props.src,
  () => {
    failed.value = false
  }
)

const palettes = [
  ['#CDB99B', '#7E947F', '#E7D9C0'],
  ['#A7BBAF', '#4B6E60', '#DDE3D6'],
  ['#D8A98A', '#895142', '#F0D9C4'],
  ['#9BAA85', '#3E5E45', '#D8DCC2'],
  ['#C6AF9A', '#715D4C', '#EAD8BF'],
  ['#879B9D', '#394E53', '#D7DFD8']
]

const palette = computed(() => {
  const numeric = [...String(props.seed || props.alt || '0')].reduce(
    (sum, char) => sum + char.charCodeAt(0),
    0
  )
  return palettes[numeric % palettes.length]
})

const resolvedSrc = computed(() => resolveAssetUrl(props.src))
const showImage = computed(() => resolvedSrc.value && !failed.value)
const isAvatar = computed(() => props.type === 'avatar')
const styleVars = computed(() => ({
  '--fallback-a': palette.value[0],
  '--fallback-b': palette.value[1],
  '--fallback-c': palette.value[2],
  aspectRatio: props.ratio || (isAvatar.value ? '1 / 1' : '')
}))
</script>

<template>
  <div class="smart-image" :class="{ 'smart-image--avatar': isAvatar }" :style="styleVars">
    <img v-if="showImage" :src="resolvedSrc" :alt="alt" loading="lazy" @error="failed = true" />
    <div v-else class="smart-image__fallback" role="img" :aria-label="alt">
      <template v-if="isAvatar">
        <span>{{ initials(alt) }}</span>
      </template>
      <template v-else>
        <svg viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="302" cy="38" r="54" fill="var(--fallback-c)" opacity=".45" />
          <path d="M0 180C50 132 91 150 136 135c47-16 77-54 123-45 35 7 60 35 101 46v84H0Z" fill="var(--fallback-b)" opacity=".55" />
          <path d="M0 196c70-42 106-8 171-26 65-17 97-37 189-22v72H0Z" fill="var(--fallback-c)" opacity=".5" />
          <path d="M93 144V91h28v53M133 144V68h44v76M190 144v-42h27v42M230 144V85h21v59" fill="none" stroke="#F7F3E8" stroke-width="2.5" opacity=".65" />
          <path d="M18 113c65-16 103 10 160-8 45-14 102-22 163 4" fill="none" stroke="#F7F3E8" stroke-width="1" opacity=".4" stroke-dasharray="3 7" />
          <circle cx="81" cy="120" r="3.5" fill="#E66A3C" />
        </svg>
        <span class="smart-image__mark">巷游</span>
      </template>
    </div>
    <slot />
  </div>
</template>

<style scoped>
.smart-image {
  position: relative;
  width: 100%;
  overflow: hidden;
  background: var(--fallback-b);
  isolation: isolate;
}

.smart-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s var(--ease);
}

.smart-image__fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background:
    linear-gradient(135deg, var(--fallback-a), var(--fallback-b));
}

.smart-image__fallback::after {
  position: absolute;
  inset: 0;
  content: '';
  opacity: 0.35;
  background-image: radial-gradient(rgba(255, 255, 255, 0.4) 0.6px, transparent 0.6px);
  background-size: 8px 8px;
}

.smart-image__fallback svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.smart-image__mark {
  position: absolute;
  bottom: 14px;
  left: 16px;
  z-index: 1;
  color: rgba(255, 253, 247, 0.9);
  font-family: var(--font-display);
  font-size: 14px;
  letter-spacing: 0.25em;
}

.smart-image--avatar {
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--fallback-b);
}

.smart-image--avatar .smart-image__fallback {
  border-radius: inherit;
  background: linear-gradient(135deg, var(--fallback-a), var(--fallback-b));
}

.smart-image--avatar .smart-image__fallback span {
  position: relative;
  z-index: 1;
  color: #fffdf7;
  font-family: var(--font-display);
  font-size: 0.9em;
}

.smart-image--avatar img {
  border-radius: inherit;
}
</style>
