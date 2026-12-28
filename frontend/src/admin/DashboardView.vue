<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { RefreshRight, TrendCharts, DataAnalysis, ArrowUp } from '@element-plus/icons-vue'
import StatCard from '@/components/StatCard.vue'
import BaseChart from '@/components/BaseChart.vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import PageLoader from '@/components/PageLoader.vue'
import { adminApi } from '@/api/admin'

const summary = ref([])
const trend = ref([])
const heatmap = ref([])
const funnel = ref([])
const recommend = ref([])
const days = ref(7)
const loading = ref(true)
const trendLoading = ref(false)

const palette = ['#1F4E3D', '#E66A3C', '#C9A75D', '#5F8874', '#496B7A']

async function loadDashboard() {
  loading.value = true
  try {
    const [summaryData, trendData, heatmapData, funnelData, recommendData] = await Promise.all([
      adminApi.getSummary(),
      adminApi.getTrend(days.value),
      adminApi.getHeatmap(),
      adminApi.getFunnel(),
      adminApi.getRecommendReport()
    ])
    summary.value = summaryData || []
    trend.value = trendData || []
    heatmap.value = heatmapData || []
    funnel.value = funnelData || []
    recommend.value = recommendData || []
  } catch (error) {
    ElMessage.error(error.message || '看板数据加载失败')
  } finally {
    loading.value = false
    trendLoading.value = false
  }
}

async function changeDays(value) {
  days.value = value
  trendLoading.value = true
  try {
    trend.value = await adminApi.getTrend(value)
  } finally {
    trendLoading.value = false
  }
}

const trendOption = computed(() => ({
  animationDuration: 800,
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(255,253,247,.97)',
    borderColor: '#e5dfd1',
    textStyle: { color: '#21322b', fontSize: 15 }
  },
  legend: {
    top: 0,
    right: 0,
    itemWidth: 10,
    itemHeight: 10,
    icon: 'circle',
    textStyle: { color: '#7d877f', fontSize: 14 }
  },
  grid: { left: 46, right: 20, top: 42, bottom: 32 },
  xAxis: {
    type: 'category',
    boundaryGap: false,
    data: trend.value.map((item) => item.date),
    axisLine: { lineStyle: { color: '#e5dfd1' } },
    axisTick: { show: false },
    axisLabel: { color: '#7d877f', fontSize: 14, interval: days.value === 30 ? 4 : 0 }
  },
  yAxis: [
    {
      type: 'value',
      splitLine: { lineStyle: { color: '#f0ece2' } },
      axisLabel: { color: '#7d877f', fontSize: 14 }
    },
    {
      type: 'value',
      splitLine: { show: false },
      axisLabel: { color: '#7d877f', fontSize: 14 }
    }
  ],
  series: [
    {
      name: '活跃用户',
      type: 'line',
      smooth: 0.4,
      symbol: 'circle',
      symbolSize: 5,
      data: trend.value.map((item) => item.dau),
      lineStyle: { color: '#1F4E3D', width: 2.4 },
      itemStyle: { color: '#1F4E3D' },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: 'rgba(31,78,61,.2)' },
            { offset: 1, color: 'rgba(31,78,61,0)' }
          ]
        }
      }
    },
    {
      name: '打卡数',
      type: 'line',
      smooth: 0.4,
      yAxisIndex: 1,
      symbol: 'circle',
      symbolSize: 4,
      data: trend.value.map((item) => item.checkins),
      lineStyle: { color: '#E66A3C', width: 2 },
      itemStyle: { color: '#E66A3C' }
    },
    {
      name: '组队数',
      type: 'line',
      smooth: 0.4,
      yAxisIndex: 1,
      symbol: 'none',
      data: trend.value.map((item) => item.teams),
      lineStyle: { color: '#C9A75D', width: 1.5, type: 'dashed' },
      itemStyle: { color: '#C9A75D' }
    }
  ]
}))

const heatmapMax = computed(() => Math.max(2, ...heatmap.value.map((item) => Number(item.count) || 0)))
const heatmapOption = computed(() => ({
  tooltip: {
    formatter: (params) =>
      `<strong>${params.data.name}</strong><br/><span style="color:#7d877f;font-size: 12px">${params.data.route || ''}</span><br/>${params.data.count > 0 ? `打卡热度：${params.data.count} 次` : '尚未打卡'}`
  },
  grid: { left: 22, right: 22, top: 24, bottom: 20 },
  xAxis: {
    type: 'value',
    min: 119.9,
    max: 121.7,
    axisLabel: { show: false },
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { lineStyle: { color: '#f2eee5' } }
  },
  yAxis: {
    type: 'value',
    min: 30.0,
    max: 31.5,
    axisLabel: { show: false },
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { lineStyle: { color: '#f2eee5' } }
  },
  visualMap: {
    min: 0,
    max: heatmapMax.value,
    dimension: 2,
    right: 4,
    bottom: 4,
    calculable: false,
    itemWidth: 6,
    itemHeight: 55,
    textStyle: { color: '#7d877f', fontSize: 12 },
    inRange: { color: ['#dce9df', '#7fa58f', '#E66A3C'] }
  },
  series: [
    {
      type: 'effectScatter',
      data: heatmap.value.map((item) => ({
        value: [item.lng, item.lat, Number(item.count) || 0],
        name: item.name,
        route: item.route,
        count: Number(item.count) || 0,
        itemStyle: {
          color: item.count > 0 ? undefined : '#d5ddd7',
          opacity: item.count > 0 ? 1 : 0.44
        }
      })),
      symbolSize: (value) => (value[2] > 0 ? 10 + Math.sqrt(value[2]) * 6 : 6),
      showEffectOn: 'render',
      rippleEffect: { scale: 2.6, brushType: 'stroke' },
      label: { show: false }
    },
    {
      type: 'scatter',
      silent: true,
      symbolSize: 1,
      itemStyle: { opacity: 0 },
      data: [
        { value: [120.08, 30.17], name: '杭州' },
        { value: [121.55, 31.28], name: '上海' }
      ],
      label: {
        show: true,
        formatter: '{b}',
        color: '#8b968e',
        fontSize: 14,
        fontWeight: 600
      }
    }
  ]
}))

const funnelOption = computed(() => ({
  tooltip: {
    trigger: 'item',
    formatter: (params) => `${params.name}<br/>${params.data.count?.toLocaleString()} 人 · 转化 ${params.value}%`
  },
  series: [
    {
      type: 'funnel',
      top: 8,
      bottom: 6,
      left: '5%',
      width: '90%',
      minSize: '34%',
      maxSize: '100%',
      sort: 'descending',
      gap: 3,
      label: {
        show: true,
        position: 'inside',
        formatter: '{b}',
        color: '#fff',
        fontSize: 14
      },
      itemStyle: { borderWidth: 0, borderRadius: 4 },
      color: ['#1F4E3D', '#4C7564', '#789987', '#C0A36A', '#E66A3C'],
      data: funnel.value.map((item) => ({ ...item }))
    }
  ]
}))

const recommendOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  grid: { left: 80, right: 24, top: 16, bottom: 20 },
  xAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: '#f1ede4' } },
    axisLabel: { color: '#7d877f', fontSize: 14 }
  },
  yAxis: {
    type: 'category',
    data: recommend.value.map((item) => item.name),
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: '#7d877f', fontSize: 14 }
  },
  series: [
    {
      type: 'bar',
      barWidth: 9,
      data: recommend.value.map((item) => ({
        value: item.click,
        itemStyle: { color: item.color, borderRadius: [0, 5, 5, 0] }
      })),
      label: {
        show: true,
        position: 'right',
        color: '#7d877f',
        fontSize: 13,
        formatter: (params) => `${recommend.value[params.dataIndex]?.conversion || 0}%`
      }
    }
  ]
}))

const rateCards = computed(() => {
  const success = summary.value.find((item) => item.key === 'successRate')
  const redeem = summary.value.find((item) => item.key === 'redeemRate')
  return [
    { label: '组队成团率', value: parseFloat(success?.value || '78.4'), color: '#1F4E3D', caption: '较上周 +3.1%' },
    { label: '优惠券核销率', value: parseFloat(redeem?.value || '61.8'), color: '#E66A3C', caption: '较上周 +1.7%' }
  ]
})

onMounted(loadDashboard)
</script>

<template>
  <div class="admin-dashboard">
    <AdminPageHeader eyebrow="Overview" title="数据大屏" description="实时观察城市漫步的呼吸与脉搏。">
      <button class="admin-refresh" :disabled="loading" @click="loadDashboard"><RefreshRight /> 刷新数据</button>
    </AdminPageHeader>

    <PageLoader v-if="loading" variant="page" text="正在汇总城市运营数据…" />
    <template v-else>
      <div class="summary-grid">
        <StatCard
          v-for="item in summary"
          :key="item.key"
          :label="item.label"
          :value="item.value"
          :delta="item.delta"
          :icon="item.icon"
          :tone="item.tone"
          caption="较昨日"
        />
      </div>

      <div class="dashboard-grid">
        <section class="panel panel--trend">
          <div class="panel__head">
            <div><span class="panel__eyebrow">ACTIVITY TREND</span><h2>用户活跃趋势</h2></div>
            <div class="panel__toggle">
              <button :class="{ 'is-active': days === 7 }" @click="changeDays(7)">近 7 日</button>
              <button :class="{ 'is-active': days === 30 }" @click="changeDays(30)">近 30 日</button>
            </div>
          </div>
          <div v-loading="trendLoading">
            <BaseChart :option="trendOption" :height="300" />
          </div>
        </section>

        <section class="panel panel--heatmap">
          <div class="panel__head">
            <div><span class="panel__eyebrow">CHECK-IN HEATMAP</span><h2>打卡热力分布</h2></div>
            <span class="panel__hint">按经纬度聚合</span>
          </div>
          <BaseChart :option="heatmapOption" :height="300" />
        </section>

        <section class="panel panel--funnel">
          <div class="panel__head">
            <div><span class="panel__eyebrow">BUSINESS FUNNEL</span><h2>用户业务漏斗</h2></div>
            <span class="panel__hint">曝光 → 完成打卡</span>
          </div>
          <BaseChart :option="funnelOption" :height="285" />
        </section>

        <section class="panel panel--recommend">
          <div class="panel__head">
            <div><span class="panel__eyebrow">RECOMMENDATION</span><h2>推荐策略转化</h2></div>
            <span class="panel__hint">点击量 / 转化率</span>
          </div>
          <BaseChart :option="recommendOption" :height="220" />
          <div class="recommend-foot">
            <span><i style="background:#1F4E3D"></i>横条为点击量</span>
            <span>右侧数字为转化率</span>
          </div>
        </section>

        <section class="panel panel--rates">
          <div class="panel__head">
            <div><span class="panel__eyebrow">CORE RATES</span><h2>核心转化率</h2></div>
          </div>
          <div class="rate-list">
            <div v-for="rate in rateCards" :key="rate.label" class="rate-item">
              <div class="rate-item__head"><span>{{ rate.label }}</span><strong>{{ rate.value }}%</strong></div>
              <div class="rate-item__bar"><span :style="{ width: `${rate.value}%`, background: rate.color }"></span></div>
              <small>{{ rate.caption }}</small>
            </div>
            <div class="rate-meta">
              <div><span>今日新增路线</span><strong>6</strong><small>官方 4 · 用户共创 2</small></div>
              <div><span>待处理工单</span><strong>2</strong><small class="is-warn">需要今日处理</small></div>
            </div>
          </div>
        </section>

        <section class="panel panel--ops">
          <div class="panel__head">
            <div><span class="panel__eyebrow">OPERATION PULSE</span><h2>今日运营脉搏</h2></div>
            <TrendCharts class="panel__head-icon" />
          </div>
          <div class="ops-list">
            <div><span class="ops-list__dot is-green"></span><div><strong>组队活动正常</strong><small>4 支队伍进行中，无高风险事件</small></div><em>正常</em></div>
            <div><span class="ops-list__dot is-orange"></span><div><strong>内容审核队列</strong><small>2 条待审核动态等待处理</small></div><em>2 条</em></div>
            <div><span class="ops-list__dot is-gold"></span><div><strong>商家结算提醒</strong><small>2 笔结算单仍未标记支付</small></div><em>待结算</em></div>
          </div>
          <div class="ops-callout">
            <DataAnalysis />
            <div><strong>推荐转化较上周提升 2.8%</strong><p>CF 权重 0.35 的当前配置运行良好，可继续保持观察。</p></div>
            <ArrowUp />
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<style scoped>
.admin-refresh {
  display: inline-flex;
  height: 41px;
  align-items: center;
  gap: 6px;
  padding: 0 14px;
  border: 1px solid #ddd6c8;
  border-radius: 10px;
  background: #fffdf7;
  color: var(--forest);
  font-size: 15px;
  cursor: pointer;
}

.admin-refresh svg {
  width: 14px;
}

.admin-refresh:disabled {
  opacity: 0.5;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 14px;
}

.summary-grid :deep(.stat-card) {
  min-height: 156px;
  padding: 20px;
  border-radius: 16px;
}

.summary-grid :deep(.stat-card__value) {
  font-size: 30px;
}

.summary-grid :deep(.stat-card__label) {
  font-size: 16px;
}

.summary-grid :deep(.stat-card__delta),
.summary-grid :deep(.stat-card__caption),
.summary-grid :deep(.stat-card__value small) {
  font-size: 14px;
}

.summary-grid :deep(.stat-card__icon) {
  width: 40px;
  height: 40px;
}

.summary-grid :deep(.stat-card__icon svg) {
  width: 18px;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: 17px;
  margin-top: 18px;
}

.panel {
  min-width: 0;
  padding: 24px;
  border: 1px solid #e2dccf;
  border-radius: 17px;
  background: #fffdf7;
  box-shadow: 0 2px 10px rgba(30, 54, 43, 0.025);
}

.panel--trend {
  grid-column: span 1;
}

.panel--recommend {
  grid-column: span 1;
}

.panel--rates,
.panel--ops {
  min-height: 0;
}

.panel__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 11px;
}

.panel__eyebrow {
  color: #8f682c;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.13em;
}

.panel__head h2 {
  margin-top: 2px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 23px;
  font-weight: 600;
  line-height: 1.3;
}

.panel__hint {
  color: #677168;
  font-size: 14px;
  white-space: nowrap;
}

.panel__head-icon {
  width: 22px;
  color: #8aa393;
}

.panel__toggle {
  display: flex;
  padding: 2px;
  border-radius: 7px;
  background: #f4f0e6;
}

.panel__toggle button {
  padding: 5px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: #677168;
  font-size: 14px;
  cursor: pointer;
}

.panel__toggle button.is-active {
  background: #fffdf7;
  color: var(--forest);
  box-shadow: 0 1px 5px rgba(30, 54, 43, 0.08);
}

.recommend-foot {
  display: flex;
  justify-content: space-between;
  margin-top: 6px;
  color: #677168;
  font-size: 14px;
}

.recommend-foot span {
  display: ellipsis;
  align-items: center;
  gap: 5px;
}

.recommend-foot i {
  display: inline-block;
  width: 6px;
  height: 6px;
  margin-right: 5px;
  border-radius: 50%;
}

.rate-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding-top: 14px;
}

.rate-item__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.rate-item__head span {
  color: var(--ink-soft);
  font-size: 15px;
}

.rate-item__head strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 27px;
  font-weight: 500;
}

.rate-item__bar {
  height: 6px;
  margin-top: 7px;
  overflow: hidden;
  border-radius: 119px;
  background: #f0ece2;
}

.rate-item__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
}

.rate-item small {
  display: block;
  margin-top: 5px;
  color: #677168;
  font-size: 14px;
}

.rate-meta {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 11px;
  margin-top: 4px;
  padding-top: 18px;
  border-top: 1px dashed #e5dfd1;
}

.rate-meta div {
  display: flex;
  flex-direction: column;
  padding: 12px;
  border-radius: 10px;
  background: #f7f4eb;
}

.rate-meta span {
  color: #5f6b63;
  font-size: 14px;
}

.rate-meta strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 500;
}

.rate-meta small {
  color: #677168;
  font-size: 13px;
}

.rate-meta small.is-warn {
  color: var(--terracotta);
}

.ops-list {
  padding-top: 6px;
}

.ops-list > div {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 0;
  border-bottom: 1px dashed #e5dfd1;
}

.ops-list__dot {
  width: 7px;
  height: 7px;
  flex: 0 0 auto;
  margin-top: 6px;
  border-radius: 50%;
}

.ops-list__dot.is-green {
  background: #5f9677;
}

.ops-list__dot.is-orange {
  background: var(--terracotta);
}

.ops-list__dot.is-gold {
  background: var(--gold);
}

.ops-list > div div {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.ops-list strong {
  color: var(--ink);
  font-size: 14px;
}

.ops-list small {
  margin-top: 1px;
  color: #5f6b63;
  font-size: 14px;
}

.ops-list em {
  color: #8a998e;
  font-size: 14px;
  font-style: normal;
}

.ops-callout {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-top: 16px;
  padding: 13px;
  border-radius: 11px;
  background: #f1f5ef;
}

.ops-callout > svg:first-child {
  width: 22px;
  color: var(--forest);
}

.ops-callout div {
  flex: 1;
}

.ops-callout strong {
  color: var(--forest);
  font-size: 14px;
}

.ops-callout p {
  margin-top: 2px;
  color: #89968b;
  font-size: 14px;
  line-height: 1.6;
}

.ops-callout > svg:last-child {
  width: 16px;
  color: var(--terracotta);
}

@media (max-width: 1280px) {
  .summary-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 1000px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
  .panel--trend {
    grid-column: span 1;
  }
}

@media (max-width: 768px) {
  .summary-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }
  .summary-grid :deep(.stat-card) {
    min-height: 134px;
    padding: 16px;
  }
  .summary-grid :deep(.stat-card__value) {
    font-size: 27px;
  }
  .summary-grid :deep(.stat-card__label) {
    font-size: 15px;
  }
  .summary-grid :deep(.stat-card__icon) {
    width: 32px;
    height: 32px;
  }
  .dashboard-grid {
    gap: 12px;
    margin-top: 12px;
  }
  .panel {
    padding: 18px;
  }
  .panel__head h2 {
    font-size: 21px;
  }
  .panel__hint {
    display: none;
  }
  .panel :deep(.base-chart) {
    min-height: 300px;
  }
}
</style>
