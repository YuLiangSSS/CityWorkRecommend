<script setup>
import { computed } from 'vue'
import { ElMessage } from 'element-plus'
import { Download, Link } from '@element-plus/icons-vue'
import SmartImage from './SmartImage.vue'
import { formatDistance, formatDuration } from '@/utils/format'
import { resolveAssetUrl } from '@/utils/assets'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  route: { type: Object, default: () => ({}) },
  poster: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['update:modelValue'])

const qrCells = computed(() => {
  const seed = Number(props.route.id) || 7
  const cells = []
  for (let row = 0; row < 21; row += 1) {
    for (let col = 0; col < 21; col += 1) {
      const finder =
        (row < 7 && col < 7) ||
        (row < 7 && col > 13) ||
        (row > 13 && col < 7)
      const border =
        finder &&
        (row % 7 === 0 || col % 7 === 0 || row % 7 === 6 || col % 7 === 6 || (row % 7 > 1 && row % 7 < 5 && col % 7 > 1 && col % 7 < 5))
      const random = ((row * 31 + col * 17 + seed * 13) * (row + 3) + col * 7) % 11 < 5
      cells.push({ row, col, on: border || (!finder && random) })
    }
  }
  return cells
})

const shareUrl = computed(
  () => props.poster?.shareUrl || `${window.location.origin}/routes/${props.route.id}`
)

async function copyLink() {
  try {
    await navigator.clipboard.writeText(shareUrl.value)
    ElMessage.success('路线链接已复制')
  } catch {
    ElMessage.info(shareUrl.value)
  }
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + width, y, x + width, y + height, radius)
  ctx.arcTo(x + width, y + height, x, y + height, radius)
  ctx.arcTo(x, y + height, x, y, radius)
  ctx.arcTo(x, y, x + width, y, radius)
  ctx.closePath()
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
  const chars = [...String(text)]
  let line = ''
  let lineCount = 0
  for (let i = 0; i < chars.length; i += 1) {
    const test = line + chars[i]
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lineCount * lineHeight)
      line = chars[i]
      lineCount += 1
      if (lineCount >= maxLines) return
    } else {
      line = test
    }
  }
  if (line && lineCount < maxLines) ctx.fillText(line, x, y + lineCount * lineHeight)
}

async function downloadPoster() {
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 1280
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#F7F3E8'
  ctx.fillRect(0, 0, 900, 1280)
  ctx.fillStyle = '#1F4E3D'
  roundRect(ctx, 48, 48, 804, 1184, 36)
  ctx.fill()

  const image = await loadImage(resolveAssetUrl(props.route.coverUrl || props.poster.coverUrl))
  if (image) {
    const ratio = image.width / image.height
    let drawWidth = 704
    let drawHeight = 520
    if (ratio > drawWidth / drawHeight) {
      drawHeight = drawWidth / ratio
    } else {
      drawWidth = drawHeight * ratio
    }
    ctx.save()
    roundRect(ctx, 98, 98, 704, 520, 24)
    ctx.clip()
    ctx.drawImage(image, 98 + (704 - drawWidth) / 2, 98 + (520 - drawHeight) / 2, drawWidth, drawHeight)
    const gradient = ctx.createLinearGradient(0, 400, 0, 620)
    gradient.addColorStop(0, 'rgba(16,42,32,0)')
    gradient.addColorStop(1, 'rgba(16,42,32,.55)')
    ctx.fillStyle = gradient
    ctx.fillRect(98, 98, 704, 520)
    ctx.restore()
  } else {
    const gradient = ctx.createLinearGradient(98, 98, 802, 618)
    gradient.addColorStop(0, '#A6B7A3')
    gradient.addColorStop(1, '#355B47')
    roundRect(ctx, 98, 98, 704, 520, 24)
    ctx.fillStyle = gradient
    ctx.fill()
  }

  ctx.fillStyle = '#F7F3E8'
  ctx.font = '500 18px "PingFang SC", sans-serif'
  ctx.fillText('C I T Y W A L K   ·   巷 游', 98, 78)
  ctx.fillStyle = 'rgba(247,243,232,.82)'
  ctx.font = '500 22px "PingFang SC", sans-serif'
  ctx.fillText(`${props.route.city || '杭州'} · ${props.route.district || '城市漫步'}`, 98, 674)

  ctx.fillStyle = '#F7F3E8'
  ctx.font = '600 48px "Noto Serif SC", "Songti SC", serif'
  wrapText(ctx, props.route.title || '城市漫步', 98, 744, 704, 63, 2)

  ctx.fillStyle = 'rgba(247,243,232,.68)'
  ctx.font = '400 21px "PingFang SC", sans-serif'
  wrapText(ctx, props.route.subtitle || '在城市褶皱里，走出一条自己的路。', 98, 872, 620, 34, 2)

  ctx.strokeStyle = 'rgba(247,243,232,.2)'
  ctx.beginPath()
  ctx.moveTo(98, 980)
  ctx.lineTo(802, 980)
  ctx.stroke()

  ctx.fillStyle = '#E9D8B4'
  ctx.font = '600 20px "PingFang SC", sans-serif'
  const stats = [
    ['距离', formatDistance(props.route.distance || 0)],
    ['时长', formatDuration(props.route.duration || 0)],
    ['途经', `${props.route.spots?.length || props.route.spotCount || 0} 站`]
  ]
  stats.forEach(([label, value], index) => {
    const x = 98 + index * 180
    ctx.fillStyle = 'rgba(247,243,232,.5)'
    ctx.font = '400 16px "PingFang SC", sans-serif'
    ctx.fillText(label, x, 1028)
    ctx.fillStyle = '#F7F3E8'
    ctx.font = '600 27px "DM Serif Display", "Noto Serif SC", serif'
    ctx.fillText(value, x, 1066)
  })

  ctx.fillStyle = '#F7F3E8'
  roundRect(ctx, 628, 1010, 160, 160, 18)
  ctx.fill()
  ctx.fillStyle = '#1F4E3D'
  const cell = 6
  qrCells.value.forEach((item) => {
    if (item.on) {
      ctx.fillRect(640 + item.col * cell, 1024 + item.row * cell, cell - 1, cell - 1)
    }
  })

  ctx.fillStyle = 'rgba(247,243,232,.4)'
  ctx.font = '400 15px "PingFang SC", sans-serif'
  ctx.fillText('长按识别小程序码 · 发现更多城市散步路线', 98, 1192)

  const link = document.createElement('a')
  link.download = `巷游-${props.route.title || '城市漫步'}.png`
  link.href = canvas.toDataURL('image/png')
  link.click()
  ElMessage.success('海报已保存')
}
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    width="760px"
    :show-close="false"
    class="poster-dialog"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="poster-layout">
      <div class="poster-preview">
        <div class="poster-preview__cover">
          <SmartImage :src="route.coverUrl || poster.coverUrl" :alt="route.title" :seed="route.id" />
          <div class="poster-preview__cover-shade"></div>
          <div class="poster-preview__brand">巷游 · CITYWALK</div>
        </div>
        <div class="poster-preview__body">
          <p class="poster-preview__location">{{ route.city }} · {{ route.district }}</p>
          <h3>{{ route.title || poster.title }}</h3>
          <p class="poster-preview__sub">{{ route.subtitle || poster.subtitle }}</p>
          <div class="poster-preview__stats">
            <span><small>距离</small><b>{{ formatDistance(route.distance || 0) }}</b></span>
            <span><small>时长</small><b>{{ formatDuration(route.duration || 0) }}</b></span>
            <span><small>途经</small><b>{{ route.spots?.length || route.spotCount || 0 }} 站</b></span>
          </div>
          <div class="poster-preview__qr">
            <div class="poster-qr">
              <i
                v-for="(cell, index) in qrCells"
                :key="index"
                :class="{ 'is-on': cell.on }"
                :style="{ gridRow: cell.row + 1, gridColumn: cell.col + 1 }"
              ></i>
            </div>
            <div>
              <strong>扫码一起走</strong>
              <span>路线详情 · 组队入口</span>
            </div>
          </div>
        </div>
      </div>

      <div class="poster-side">
        <span class="eyebrow">Share the walk</span>
        <h2>把这段路<br />分享给同行的人</h2>
        <p>海报会带上路线亮点、距离和打卡点。保存到相册，或者把链接发给朋友。</p>
        <div class="poster-side__actions">
          <button class="btn btn--accent" @click="downloadPoster"><Download /> 保存海报</button>
          <button class="btn btn--ghost" @click="copyLink"><Link /> 复制链接</button>
          <button class="poster-side__close" @click="emit('update:modelValue', false)">先不分享</button>
        </div>
        <div class="poster-side__tip">
          <span>小提示</span>
          小程序码为演示占位，接入微信后由后端返回真实码。
        </div>
      </div>
    </div>
  </el-dialog>
</template>

<style scoped>
.poster-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(250px, 0.75fr);
  gap: 32px;
  padding: 8px 4px;
}

.poster-preview {
  overflow: hidden;
  border-radius: 22px;
  background: var(--forest-deep);
  color: var(--ivory);
  box-shadow: var(--shadow-3);
}

.poster-preview__cover {
  position: relative;
  height: 250px;
}

.poster-preview__cover :deep(.smart-image),
.poster-preview__cover :deep(img) {
  height: 100%;
}

.poster-preview__cover-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(12, 38, 28, 0.05), rgba(12, 38, 28, 0.65));
}

.poster-preview__brand {
  position: absolute;
  top: 17px;
  left: 19px;
  color: rgba(247, 243, 232, 0.8);
  font-size: 8px;
  font-weight: 650;
  letter-spacing: 0.2em;
}

.poster-preview__body {
  padding: 22px;
}

.poster-preview__location {
  color: rgba(247, 243, 232, 0.5);
  font-size: 9px;
  letter-spacing: 0.1em;
}

.poster-preview h3 {
  margin-top: 7px;
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 600;
  line-height: 1.35;
}

.poster-preview__sub {
  margin-top: 6px;
  color: rgba(247, 243, 232, 0.6);
  font-size: 10px;
}

.poster-preview__stats {
  display: flex;
  gap: 28px;
  margin-top: 18px;
  padding-top: 15px;
  border-top: 1px solid rgba(247, 243, 232, 0.13);
}

.poster-preview__stats span {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.poster-preview__stats small {
  color: rgba(247, 243, 232, 0.4);
  font-size: 8px;
}

.poster-preview__stats b {
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 500;
}

.poster-preview__qr {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-top: 18px;
  padding-top: 15px;
  border-top: 1px solid rgba(247, 243, 232, 0.13);
}

.poster-qr {
  display: grid;
  width: 58px;
  height: 58px;
  flex: 0 0 auto;
  grid-template-columns: repeat(21, 1fr);
  grid-template-rows: repeat(21, 1fr);
  gap: 0;
  padding: 5px;
  border-radius: 6px;
  background: var(--ivory);
}

.poster-qr i {
  display: block;
  background: transparent;
}

.poster-qr i.is-on {
  background: var(--forest-deep);
}

.poster-preview__qr div:last-child {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.poster-preview__qr strong {
  font-size: 11px;
}

.poster-preview__qr span {
  color: rgba(247, 243, 232, 0.45);
  font-size: 8px;
}

.poster-side {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.poster-side h2 {
  margin-top: 10px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 31px;
  font-weight: 600;
  line-height: 1.4;
}

.poster-side > p {
  margin-top: 14px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.poster-side__actions {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 26px;
}

.poster-side__actions .btn {
  justify-content: center;
}

.poster-side__close {
  padding: 8px;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  cursor: pointer;
}

.poster-side__close:hover {
  color: var(--ink);
}

.poster-side__tip {
  margin-top: 22px;
  padding: 12px;
  border-radius: 12px;
  background: var(--ivory);
  color: var(--muted);
  font-size: 9px;
  line-height: 1.6;
}

.poster-side__tip span {
  display: block;
  margin-bottom: 2px;
  color: var(--terracotta);
  font-weight: 650;
}

@media (max-width: 700px) {
  .poster-layout {
    grid-template-columns: 1fr;
    gap: 22px;
  }
  .poster-preview__cover {
    height: 190px;
  }
  .poster-side h2 {
    font-size: 25px;
  }
  .poster-side__actions {
    margin-top: 18px;
  }
}
</style>
