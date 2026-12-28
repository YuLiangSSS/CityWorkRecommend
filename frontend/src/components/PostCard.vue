<script setup>
import { ChatDotRound, MoreFilled, Star, Upload } from '@element-plus/icons-vue'
import SmartImage from './SmartImage.vue'
import { formatNumber, relativeTime } from '@/utils/format'

defineProps({
  post: { type: Object, required: true },
  compact: { type: Boolean, default: false }
})

defineEmits(['like', 'repost'])
</script>

<template>
  <article class="post-card" :class="{ 'post-card--compact': compact }">
    <header class="post-card__head">
      <SmartImage :src="post.avatar" :alt="post.nickname" :seed="post.nickname" type="avatar" class="post-card__avatar" />
      <div class="post-card__user">
        <RouterLink :to="post.userId ? `/users/${post.userId}` : '/community'" class="post-card__name-row">
          <strong>{{ post.nickname }}</strong>
          <span class="post-card__level">{{ post.level || 'Lv.3' }}</span>
        </RouterLink>
        <span class="post-card__time">{{ relativeTime(post.createdAt) }} · 来自城市现场</span>
      </div>
      <button class="post-card__more" aria-label="更多"><MoreFilled /></button>
    </header>

    <RouterLink :to="`/community/${post.id}`" class="post-card__content-link">
      <p class="post-card__content">{{ post.content }}</p>
      <div
        v-if="post.images?.length"
        class="post-card__images"
        :class="[`post-card__images--${Math.min(post.images.length, 3)}`]"
      >
        <SmartImage
          v-for="(image, index) in post.images.slice(0, 3)"
          :key="index"
          :src="image"
          :alt="`${post.nickname} 的动态图片 ${index + 1}`"
          :seed="`${post.id}-${index}`"
        />
        <span v-if="post.images.length > 3" class="post-card__more-count">+{{ post.images.length - 3 }}</span>
      </div>
    </RouterLink>

    <RouterLink v-if="post.routeTitle" :to="`/routes/${post.routeId}`" class="post-card__route">
      <span class="post-card__route-icon">≈</span>
      <span>
        <small>关联路线</small>
        {{ post.routeTitle }}
      </span>
      <b>→</b>
    </RouterLink>

    <footer class="post-card__actions">
      <button class="post-card__action" :class="{ 'is-liked': post.liked }" @click="$emit('like', post)">
        <Star />
        <span>{{ formatNumber(post.likeCount) }}</span>
      </button>
      <RouterLink :to="`/community/${post.id}`" class="post-card__action">
        <ChatDotRound />
        <span>{{ formatNumber(post.commentCount) }}</span>
      </RouterLink>
      <button class="post-card__action" @click="$emit('repost', post)">
        <Upload />
        <span>{{ formatNumber(post.repostCount) }}</span>
      </button>
      <span v-if="post.topic" class="post-card__topic">#{{ post.topic }}</span>
    </footer>
  </article>
</template>

<style scoped>
.post-card {
  padding: 22px;
  border: 1px solid rgba(210, 200, 181, 0.55);
  border-radius: var(--radius-md);
  background: var(--paper);
  box-shadow: var(--shadow-1);
  transition: box-shadow 0.3s var(--ease), transform 0.3s var(--ease);
}

.post-card:hover {
  box-shadow: var(--shadow-2);
  transform: translateY(-2px);
}

.post-card__head {
  display: flex;
  align-items: center;
  gap: 11px;
}

.post-card__avatar {
  width: 42px;
  height: 42px;
  font-size: 16px;
}

.post-card__user {
  min-width: 0;
  flex: 1;
}

.post-card__name-row {
  display: flex;
  align-items: center;
  gap: 7px;
}

.post-card__name-row:hover strong {
  color: var(--terracotta);
}

.post-card__name-row strong {
  color: var(--ink);
  font-size: 13px;
  font-weight: 700;
}

.post-card__level {
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--gold-soft);
  color: #906d2f;
  font-size: 8px;
  font-weight: 700;
}

.post-card__time {
  display: block;
  margin-top: 1px;
  color: var(--muted);
  font-size: 10px;
}

.post-card__more {
  display: grid;
  width: 30px;
  height: 30px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.post-card__more:hover {
  background: var(--ivory);
}

.post-card__more svg {
  width: 16px;
}

.post-card__content {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 14px;
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.9;
  white-space: pre-line;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 5;
}

.post-card--compact .post-card__content {
  -webkit-line-clamp: 2;
}

.post-card__images {
  display: grid;
  gap: 6px;
  height: 235px;
  margin-top: 14px;
  overflow: hidden;
  border-radius: var(--radius-sm);
}

.post-card__images--1 {
  grid-template-columns: 1fr;
}

.post-card__images--2 {
  height: 190px;
  grid-template-columns: repeat(2, 1fr);
}

.post-card__images--3 {
  grid-template-columns: 2fr 1fr;
  grid-template-rows: repeat(2, 1fr);
}

.post-card__images--3 :deep(.smart-image:first-child) {
  grid-row: span 2;
}

.post-card__images :deep(.smart-image) {
  min-width: 0;
  height: 100%;
}

.post-card__images :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.post-card__images:hover :deep(img) {
  transform: scale(1.025);
}

.post-card__more-count {
  position: absolute;
  right: 10px;
  bottom: 10px;
  z-index: 2;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(15, 40, 31, 0.6);
  color: white;
  font-size: 10px;
}

.post-card__route {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--ivory);
  color: var(--forest);
  font-size: 11px;
  transition: background 0.25s ease;
}

.post-card__route:hover {
  background: var(--forest-soft);
}

.post-card__route-icon {
  display: grid;
  width: 25px;
  height: 25px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--forest);
  color: var(--paper);
  font-family: var(--font-display);
}

.post-card__route span:nth-child(2) {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  font-weight: 650;
}

.post-card__route small {
  color: var(--muted);
  font-size: 8px;
  font-weight: 500;
  letter-spacing: 0.08em;
}

.post-card__route b {
  color: var(--terracotta);
}

.post-card__actions {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
}

.post-card__action {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  cursor: pointer;
  transition: color 0.2s ease;
}

.post-card__action:hover {
  color: var(--forest);
}

.post-card__action.is-liked {
  color: var(--terracotta);
}

.post-card__action svg {
  width: 15px;
  height: 15px;
}

.post-card__topic {
  margin-left: auto;
  color: var(--forest-3);
  font-size: 10px;
  font-weight: 600;
}

@media (max-width: 540px) {
  .post-card {
    padding: 17px;
  }
  .post-card__images {
    height: 190px;
  }
  .post-card__images--2 {
    height: 150px;
  }
  .post-card__actions {
    gap: 16px;
  }
}
</style>
