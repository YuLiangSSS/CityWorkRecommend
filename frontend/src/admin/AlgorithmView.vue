<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Setting, MagicStick, Check, RefreshRight, InfoFilled } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import BaseChart from '@/components/BaseChart.vue'
import { adminApi } from '@/api/admin'

const loading = ref(true)
const saving = ref(false)
const weights = reactive({ cf: 35, interest: 30, distance: 20, hot: 15 })
const extra = reactive({ candidateLimit: 80, coldStartThreshold: 5 })

const weightItems = [
  { key: 'cf', label: '协同过滤（UserCF / ItemCF）', short: 'CF', desc: '参考相似用户与相似路线的行为，发现你还没收藏过的同类路线。', color: '#1F4E3D' },
  { key: 'interest', label: '兴趣标签匹配', short: '兴趣', desc: '把你的兴趣标签与路线主题做匹配，新用户冷启动阶段权重会适度提高。', color: '#5F8874' },
  { key: 'distance', label: 'LBS 距离衰减', short: '距离', desc: '距离越近权重越高，超过 20km 后按指数衰减，让推荐更贴近当下。', color: '#C9A75D' },
  { key: 'hot', label: '城市热度', short: '热度', desc: '综合浏览、收藏与打卡的实时热度，保留城市正在发生的新鲜感。', color: '#E66A3C' }
]

const sum = computed(() => Object.values(weights).reduce((total, value) => total + Number(value), 0))

const previewOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  grid: { left: 30, right: 15, top: 20, bottom: 25 },
  xAxis: { type: 'category', data: weightItems.map((item) => item.short), axisTick: { show: false }, axisLine: { lineStyle: { color: '#e5dfd1' } }, axisLabel: { color: '#7d877f', fontSize: 12 } },
  yAxis: { type: 'value', max: 100, splitLine: { lineStyle: { color: '#f3efe6' } }, axisLabel: { color: '#7d877f', fontSize: 12 } },
  series: [
    {
      type: 'bar',
      barWidth: 26,
      data: weightItems.map((item) => ({ value: weights[item.key], itemStyle: { color: item.color, borderRadius: [5, 5, 0, 0] } })),
      label: { show: true, position: 'top', color: '#7d877f', fontSize: 12, formatter: '{c}%' }
    }
  ]
}))

async function loadConfigs() {
  loading.value = true
  try {
    const data = await adminApi.getConfigs()
    weights.cf = Math.round(Number(data.cfWeight ?? 0.35) * 100)
    weights.interest = Math.round(Number(data.interestWeight ?? 0.3) * 100)
    weights.distance = Math.round(Number(data.distanceWeight ?? 0.2) * 100)
    weights.hot = Math.round(Number(data.hotWeight ?? 0.15) * 100)
    extra.candidateLimit = Number(data.candidateLimit ?? 80)
    extra.coldStartThreshold = Number(data.coldStartThreshold ?? 5)
  } catch (error) {
    ElMessage.error(error.message || '算法配置加载失败')
  } finally {
    loading.value = false
  }
}

function applyPreset(type) {
  if (type === 'balanced') Object.assign(weights, { cf: 35, interest: 30, distance: 20, hot: 15 })
  if (type === 'interest') Object.assign(weights, { cf: 25, interest: 45, distance: 18, hot: 12 })
  if (type === 'local') Object.assign(weights, { cf: 28, interest: 25, distance: 35, hot: 12 })
  if (type === 'hot') Object.assign(weights, { cf: 30, interest: 20, distance: 20, hot: 30 })
}

function normalize() {
  if (!sum.value) return
  const keys = Object.keys(weights)
  const scaled = keys.map((key) => Math.round((weights[key] / sum.value) * 100))
  const diff = 100 - scaled.reduce((total, value) => total + value, 0)
  scaled[0] += diff
  keys.forEach((key, index) => {
    weights[key] = scaled[index]
  })
}

async function save() {
  if (sum.value !== 100) {
    normalize()
  }
  saving.value = true
  try {
    await adminApi.saveConfigs({
      cfWeight: weights.cf / 100,
      interestWeight: weights.interest / 100,
      distanceWeight: weights.distance / 100,
      hotWeight: weights.hot / 100,
      candidateLimit: extra.candidateLimit,
      coldStartThreshold: extra.coldStartThreshold
    })
    ElMessage.success('算法权重已保存并写入审计日志')
  } catch (error) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

onMounted(loadConfigs)
</script>

<template>
  <div class="admin-algorithm">
    <AdminPageHeader eyebrow="Recommendation lab" title="算法权重配置" description="调整推荐算法的四维权重，观察不同城市漫步偏好的推荐结果。">
      <button class="algo-btn algo-btn--ghost" @click="loadConfigs"><RefreshRight /> 重新载入</button>
      <button class="algo-btn" :disabled="saving" @click="save"><Check /> {{ saving ? '保存中…' : '保存配置' }}</button>
    </AdminPageHeader>

    <div class="algo-note">
      <MagicStick />
      <div><strong>推荐公式</strong><span>Score = CF × {{ weights.cf }}% + 兴趣 × {{ weights.interest }}% + 距离 × {{ weights.distance }}% + 热度 × {{ weights.hot }}%</span></div>
      <em :class="{ 'is-warn': sum !== 100 }">{{ sum === 100 ? '权重总和正常' : `当前总和 ${sum}% · 保存时将自动归一化` }}</em>
    </div>

    <div class="algo-layout">
      <section class="algo-panel">
        <div class="algo-panel__head">
          <div><span class="algo-panel__eyebrow">WEIGHT MATRIX</span><h2>四维权重</h2></div>
          <div class="algo-presets">
            <button @click="applyPreset('balanced')">均衡</button>
            <button @click="applyPreset('interest')">兴趣优先</button>
            <button @click="applyPreset('local')">本地优先</button>
            <button @click="applyPreset('hot')">热度优先</button>
          </div>
        </div>
        <div v-loading="loading" class="weight-list">
          <div v-for="item in weightItems" :key="item.key" class="weight-item">
            <div class="weight-item__head">
              <div><span class="weight-item__dot" :style="{ background: item.color }"></span><strong>{{ item.label }}</strong></div>
              <span class="weight-item__value" :style="{ color: item.color }">{{ weights[item.key] }}%</span>
            </div>
            <p>{{ item.desc }}</p>
            <el-slider v-model="weights[item.key]" :min="0" :max="70" :step="1" :show-tooltip="false" />
          </div>
        </div>
        <div class="algo-advanced">
          <div class="algo-advanced__head"><span>扩展参数</span><small>ADVANCED</small></div>
          <div class="algo-advanced__grid">
            <div><label class="field-label">候选集大小 candidateLimit</label><el-input-number v-model="extra.candidateLimit" :min="20" :max="500" :step="10" style="width: 100%" /></div>
            <div><label class="field-label">冷启动阈值（收藏数）</label><el-input-number v-model="extra.coldStartThreshold" :min="1" :max="50" style="width: 100%" /></div>
          </div>
        </div>
      </section>

      <aside class="algo-aside">
        <section class="algo-preview">
          <div class="algo-panel__head">
            <div><span class="algo-panel__eyebrow">LIVE PREVIEW</span><h2>权重预览</h2></div>
            <span class="algo-preview__sum">{{ sum }}%</span>
          </div>
          <BaseChart :option="previewOption" :height="190" />
          <button class="algo-normalize" @click="normalize">一键归一化至 100%</button>
        </section>
        <section class="algo-info">
          <div class="algo-info__head"><InfoFilled /><span>参数说明</span></div>
          <p>协同过滤负责发现相似偏好，兴趣标签负责解释“为什么推荐”，距离衰减保证路线可到达，热度让新路线有机会被看到。</p>
          <div class="algo-info__list">
            <div><span>UserCF</span><strong>相似用户偏好</strong></div>
            <div><span>ItemCF</span><strong>相似路线关联</strong></div>
            <div><span>LBS</span><strong>5km 内优先</strong></div>
            <div><span>Redis ZSet</span><strong>实时热度排序</strong></div>
          </div>
        </section>
        <section class="algo-warn">
          <Setting />
          <p>生产环境建议先在候选集合上做 A/B 测试，再确认线上权重。演示环境修改立即写入本地配置状态。</p>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.algo-btn {
  display: inline-flex;
  height: 41px;
  align-items: center;
  gap: 5px;
  padding: 0 16px;
  border: 1px solid var(--forest);
  border-radius: 10px;
  background: var(--forest);
  color: #fffdf7;
  font-size: 13px;
  cursor: pointer;
}

.algo-btn svg {
  width: 14px;
}

.algo-btn--ghost {
  border-color: #ddd6c8;
  background: #fffdf7;
  color: var(--forest);
}

.algo-note {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 17px;
  padding: 17px 20px;
  border-radius: 13px;
  background: #183d30;
  color: #fffdf7;
}

.algo-note > svg {
  width: 23px;
  color: #d4b473;
}

.algo-note div {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.algo-note strong {
  font-size: 12px;
}

.algo-note span {
  color: rgba(247, 243, 232, 0.7);
  font-size: 12px;
}

.algo-note em {
  color: #9bc2a7;
  font-size: 12px;
  font-style: normal;
}

.algo-note em.is-warn {
  color: #e7a17f;
}

.algo-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(300px, 0.65fr);
  gap: 17px;
}

.algo-panel,
.algo-preview,
.algo-info,
.algo-warn {
  border: 1px solid #e2dccf;
  border-radius: 16px;
  background: #fffdf7;
}

.algo-panel {
  padding: 28px;
}

.algo-panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.algo-panel__eyebrow {
  color: #8f682c;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.algo-panel__head h2 {
  margin-top: 2px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 600;
}

.algo-presets {
  display: flex;
  gap: 4px;
  padding: 2px;
  border-radius: 7px;
  background: #f5f0e5;
}

.algo-presets button {
  padding: 5px 8px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: #5f6b63;
  font-size: 12px;
  cursor: pointer;
}

.algo-presets button:hover {
  background: #fffdf7;
  color: var(--forest);
}

.weight-list {
  margin-top: 29px;
}

.weight-item {
  margin-bottom: 29px;
}

.weight-item__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.weight-item__head > div {
  display: flex;
  align-items: center;
  gap: 8px;
}

.weight-item__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.weight-item__head strong {
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 600;
}

.weight-item__value {
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 500;
  line-height: 1;
}

.weight-item > p {
  margin: 6px 0 0 16px;
  color: #677168;
  font-size: 12px;
  line-height: 1.6;
}

.weight-item :deep(.el-slider) {
  margin: 13px 0 0;
  --el-slider-height: 4px;
}

.weight-item :deep(.el-slider__runway) {
  background: #f0ece2;
}

.weight-item :deep(.el-slider__button) {
  width: 14px;
  height: 14px;
  border-width: 2px;
}

.algo-advanced {
  margin-top: 32px;
  padding-top: 23px;
  border-top: 1px dashed #e5dfd1;
}

.algo-advanced__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--ink-soft);
  font-size: 13px;
  font-weight: 600;
}

.algo-advanced__head small {
  color: #857d6e;
  font-size: 11px;
  letter-spacing: 0.13em;
}

.algo-advanced__grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 17px;
  margin-top: 14px;
}

.algo-advanced .field-label {
  font-size: 12px;
}

.algo-aside {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.algo-preview {
  padding: 24px;
}

.algo-preview__sum {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 29px;
  font-weight: 500;
}

.algo-normalize {
  width: 100%;
  padding: 10px;
  border: 1px dashed #cfc5b4;
  border-radius: 8px;
  background: #faf7ef;
  color: var(--forest);
  font-size: 12px;
  cursor: pointer;
}

.algo-info {
  padding: 24px;
}

.algo-info__head {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--forest);
  font-size: 13px;
  font-weight: 600;
}

.algo-info__head svg {
  width: 17px;
  color: var(--terracotta);
}

.algo-info > p {
  margin-top: 10px;
  color: #5a685e;
  font-size: 12px;
  line-height: 1.8;
}

.algo-info__list {
  margin-top: 18px;
}

.algo-info__list div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  border-top: 1px dashed #e5dfd1;
}

.algo-info__list span {
  color: #677168;
  font-family: monospace;
  font-size: 12px;
}

.algo-info__list strong {
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 500;
}

.algo-warn {
  display: flex;
  gap: 10px;
  padding: 18px;
  border-color: #e8d9bd;
  background: #faf6eb;
}

.algo-warn svg {
  width: 18px;
  flex: 0 0 auto;
  color: #a68444;
}

.algo-warn p {
  color: #957842;
  font-size: 12px;
  line-height: 1.8;
}

@media (max-width: 1000px) {
  .algo-layout {
    grid-template-columns: 1fr;
  }
  .algo-aside {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
  }
  .algo-warn {
    grid-column: span 2;
  }
}

@media (max-width: 768px) {
  .algo-note {
    align-items: flex-start;
    flex-wrap: wrap;
    padding: 14px;
  }
  .algo-note div {
    flex-basis: calc(100% - 29px);
  }
  .algo-note em {
    width: 100%;
    padding-left: 35px;
  }
  .algo-panel {
    padding: 19px;
  }
  .algo-panel__head {
    display: block;
  }
  .algo-presets {
    width: fit-content;
    margin-top: 12px;
  }
  .algo-aside {
    display: flex;
  }
  .algo-advanced__grid {
    grid-template-columns: 1fr;
  }
}
</style>
