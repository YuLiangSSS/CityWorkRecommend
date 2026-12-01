<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Compass, Location, RefreshRight, Trophy } from '@element-plus/icons-vue'
import BaseChart from '@/components/BaseChart.vue'
import PageLoader from '@/components/PageLoader.vue'
import EmptyState from '@/components/EmptyState.vue'
import StatCard from '@/components/StatCard.vue'
import SmartImage from '@/components/SmartImage.vue'
import { checkinsApi } from '@/api/checkins'
import { formatDate } from '@/utils/format'

const router = useRouter()
const data = ref(null)
const loading = ref(true)
const error = ref('')
const viewMode = ref('both')
const selectedRouteId = ref(null)

const routeGroups = computed(() => {
  if (!data.value?.points) return []
  const groups = {}
  data.value.points.forEach((point) => {
    if (!groups[point.routeId]) {
      groups[point.routeId] = {
        routeId: point.routeId,
        title: point.routeTitle,
        color: point.color,
        coverUrl: point.coverUrl,
        date: point.date,
        points: []
      }
    }
    groups[point.routeId].points.push(point)
  })
  return Object.values(groups)
})

const visibleGroups = computed(() =>
  selectedRouteId.value
    ? routeGroups.value.filter((group) => Number(group.routeId) === Number(selectedRouteId.value))
    : routeGroups.value
)

const option = computed(() => {
  const groups = visibleGroups.value
  const series = []
  groups.forEach((group) => {
    const points = group.points
    if (viewMode.value !== 'points') {
      series.push({
        name: group.title,
        type: 'line',
        data: points.map((point) => [point.lng, point.lat]),
        smooth: 0.3,
        symbol: 'none',
        lineStyle: { color: group.color, width: 2.5, opacity: 0.5 },
        z: 1
      })
    }
    series.push({
      name: group.title,
      type: 'scatter',
      data: points.map((point) => ({
        value: [point.lng, point.lat],
        name: point.name,
        date: point.date,
        routeTitle: point.routeTitle,
        itemStyle: { color: group.color }
      })),
      symbolSize: (value, params) => (params.dataIndex === 0 ? 14 : 9),
      itemStyle: {
        borderColor: '#F7F3E8',
        borderWidth: 2,
        shadowBlur: 8,
        shadowColor: 'rgba(31,78,61,.18)'
      },
      label: {
        show: true,
        position: 'top',
        color: '#46544d',
        fontSize: 9,
        formatter: (params) => params.data.name
      },
      emphasis: { scale: 1.4 },
      z: 3
    })
  })
  return {
    animationDuration: 1100,
    grid: { left: 36, right: 36, top: 30, bottom: 38 },
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(255,253,247,.96)',
      borderColor: '#e5dfd1',
      textStyle: { color: '#21322b', fontSize: 11 },
      formatter: (params) => {
        const item = params.data
        if (!item?.name) return params.seriesName
        return `<strong>${item.name}</strong><br/><span style="color:#7d877f">${item.routeTitle}</span><br/><span style="color:#c9a75d">${item.date}</span>`
      }
    },
    xAxis: {
      type: 'value',
      scale: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { lineStyle: { color: 'rgba(31,78,61,.07)', type: 'dashed' } }
    },
    yAxis: {
      type: 'value',
      scale: true,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { show: false },
      splitLine: { lineStyle: { color: 'rgba(31,78,61,.07)', type: 'dashed' } }
    },
    series
  }
})

async function loadData() {
  loading.value = true
  error.value = ''
  try {
    data.value = await checkinsApi.footprintsMap()
  } catch (err) {
    error.value = err.message || '足迹暂时加载不出来'
  } finally {
    loading.value = false
  }
}

function chooseRoute(id) {
  selectedRouteId.value = selectedRouteId.value === id ? null : id
}

onMounted(loadData)
</script>

<template>
  <div class="footprints-page">
    <header class="footprints-header">
      <div class="footprints-header__inner">
        <div>
          <span class="eyebrow">My city traces</span>
          <h1 class="display-title">走过的路，<br /><em>都留在地图上。</em></h1>
          <p>每一串点，都是一次出门的理由。把它们连起来，就是你与这座城市的关系。</p>
        </div>
        <div class="footprints-header__stamp">
          <Compass />
          <strong>{{ data?.stats?.totalKm || 16.8 }}</strong>
          <span>KM<br />WALKED</span>
        </div>
      </div>
    </header>

    <div class="footprints-content">
      <PageLoader v-if="loading" variant="page" text="正在回收你走过的城市轨迹…" />
      <div v-else-if="error" class="footprints-state">
        <EmptyState title="地图暂时没有打开" :description="error" action-text="重新加载" @action="loadData" />
      </div>
      <template v-else-if="data">
        <div class="footprint-stats">
          <StatCard label="打卡点" :value="data.stats?.totalSpots || 0" unit="个" icon="pin" tone="green" caption="每一步都算数" />
          <StatCard label="走过路线" :value="data.stats?.totalRoutes || 0" unit="条" icon="route" tone="orange" caption="城市的不同切面" />
          <StatCard label="累计距离" :value="data.stats?.totalKm || 0" unit="km" icon="chart" tone="gold" caption="相当于绕西湖两圈" />
          <StatCard label="漫游天数" :value="data.stats?.totalDays || 0" unit="天" icon="star" tone="blue" caption="把周末还给自己" />
        </div>

        <section class="footprint-map-card paper-card">
          <div class="footprint-map-head">
            <div>
              <span class="eyebrow">Your map</span>
              <h2>我的城市足迹</h2>
            </div>
            <div class="map-controls">
              <button :class="{ 'is-active': viewMode === 'both' }" @click="viewMode = 'both'">轨迹与点位</button>
              <button :class="{ 'is-active': viewMode === 'points' }" @click="viewMode = 'points'">只看点位</button>
            </div>
          </div>
          <div class="footprint-map-wrap" :class="{ 'is-points-only': viewMode === 'points' }">
            <div class="footprint-map-watermark">
              <span>THE CITY<br />REMEMBERS</span>
            </div>
            <BaseChart :option="option" :height="450" />
            <div class="map-legend">
              <button
                v-for="group in routeGroups"
                :key="group.routeId"
                :class="{ 'is-active': Number(selectedRouteId) === Number(group.routeId) }"
                @click="chooseRoute(group.routeId)"
              >
                <i :style="{ background: group.color }"></i>
                {{ group.title.split('·')[0] }}
              </button>
            </div>
            <div class="map-hint">点击下方路线可单独查看一条轨迹 · 无地图底图时以坐标系示意</div>
          </div>
        </section>

        <div class="footprint-bottom">
          <section class="footprint-routes">
            <div class="footprint-section-head">
              <div><span class="eyebrow">Collected walks</span><h2>走过的路线</h2></div>
              <button class="text-link" @click="router.push('/routes')">再走一条 →</button>
            </div>
            <div class="footprint-route-list">
              <button
                v-for="group in routeGroups"
                :key="group.routeId"
                class="footprint-route"
                :class="{ 'is-active': Number(selectedRouteId) === Number(group.routeId) }"
                @click="chooseRoute(group.routeId)"
              >
                <div class="footprint-route__cover">
                  <SmartImage :src="group.coverUrl" :alt="group.title" :seed="group.routeId" />
                </div>
                <div class="footprint-route__info">
                  <span>{{ formatDate(group.date) }} · {{ group.points.length }} 个打卡点</span>
                  <strong>{{ group.title }}</strong>
                  <small>重走这条路线 <b>→</b></small>
                </div>
                <i class="footprint-route__dot" :style="{ background: group.color }"></i>
              </button>
            </div>
          </section>

          <aside class="footprint-aside">
            <div class="footprint-level">
              <span class="eyebrow">City walker</span>
              <h2>城市漫游者</h2>
              <div class="footprint-level__badge">Lv.4</div>
              <p>再走过 <strong>3.2 km</strong>，就会点亮下一枚「巷陌收藏家」徽章。</p>
              <div class="footprint-level__bar"><span style="width: 72%"></span></div>
              <div class="footprint-level__labels"><span>16.8 / 20 km</span><span>72%</span></div>
            </div>
            <div class="footprint-tip">
              <Trophy />
              <div><strong>本月新纪录</strong><span>你在 4 条不同路线留下了足迹</span></div>
            </div>
            <div class="footprint-empty">
              <span><Location /></span>
              <div><strong>下一段去哪里？</strong><p>去发现一条还未走过的路线，给地图添一条新线。</p></div>
              <button @click="router.push('/routes')"><RefreshRight /></button>
            </div>
          </aside>
        </div>
      </template>
      <EmptyState v-else title="足迹还是一张白纸" description="去走第一条路线，让地图拥有你的第一条线。" action-text="发现路线" @action="router.push('/routes')" />
    </div>
  </div>
</template>

<style scoped>
.footprints-page {
  min-height: 100vh;
}

.footprints-header {
  padding: 68px 0 55px;
  background:
    radial-gradient(circle at 80% 20%, rgba(201, 167, 93, 0.13), transparent 23%),
    linear-gradient(135deg, #ebeadf, #f7f3e8);
  border-bottom: 1px solid var(--line);
}

.footprints-header__inner {
  display: flex;
  width: min(var(--content), calc(100% - 64px));
  align-items: flex-end;
  justify-content: space-between;
  margin: 0 auto;
}

.footprints-header h1 {
  margin-top: 12px;
  color: var(--forest-deep);
  font-size: clamp(42px, 5vw, 62px);
}

.footprints-header h1 em {
  color: var(--terracotta);
  font-style: normal;
}

.footprints-header p {
  max-width: 460px;
  margin-top: 13px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.9;
}

.footprints-header__stamp {
  display: flex;
  width: 117px;
  height: 117px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--forest-3);
  border-radius: 50%;
  color: var(--forest);
  transform: rotate(7deg);
}

.footprints-header__stamp svg {
  width: 18px;
}

.footprints-header__stamp strong {
  margin-top: 4px;
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 500;
  line-height: 1;
}

.footprints-header__stamp span {
  margin-top: 2px;
  font-size: 6px;
  font-weight: 700;
  letter-spacing: 0.13em;
  line-height: 1.35;
  text-align: center;
}

.footprints-content {
  width: min(var(--content), calc(100% - 64px));
  margin: 0 auto;
  padding: 33px 0 100px;
}

.footprint-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 15px;
}

.footprints-state {
  min-height: 400px;
  border-radius: var(--radius-md);
  background: var(--paper);
}

.footprint-map-card {
  margin-top: 18px;
  padding: 25px;
}

.footprint-map-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 17px;
}

.footprint-map-head h2 {
  margin-top: 4px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
}

.map-controls {
  display: flex;
  gap: 5px;
  padding: 4px;
  border-radius: 999px;
  background: var(--ivory);
}

.map-controls button {
  padding: 6px 11px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 8px;
  cursor: pointer;
}

.map-controls button.is-active {
  background: var(--paper);
  color: var(--forest);
  box-shadow: var(--shadow-1);
}

.footprint-map-wrap {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 18px;
  background:
    radial-gradient(circle at 22% 26%, rgba(201, 167, 93, 0.11), transparent 26%),
    linear-gradient(135deg, #f2eee2, #e7eee5);
}

.footprint-map-watermark {
  position: absolute;
  top: 24px;
  right: 28px;
  color: rgba(31, 78, 61, 0.06);
  font-family: var(--font-display);
  font-size: 31px;
  font-style: italic;
  line-height: 0.92;
  text-align: right;
}

.map-legend {
  position: absolute;
  right: 17px;
  bottom: 14px;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.map-legend button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border: 1px solid rgba(210, 200, 181, 0.65);
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.78);
  color: var(--muted);
  font-size: 7px;
  cursor: pointer;
  backdrop-filter: blur(6px);
}

.map-legend button.is-active {
  color: var(--forest);
  border-color: var(--forest-3);
}

.map-legend i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
}

.map-hint {
  position: absolute;
  bottom: 18px;
  left: 18px;
  color: var(--line-dark);
  font-size: 7px;
}

.footprint-bottom {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 280px;
  gap: 27px;
  margin-top: 28px;
}

.footprint-section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 15px;
}

.footprint-section-head h2 {
  margin-top: 3px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 27px;
  font-weight: 600;
}

.footprint-route-list {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.footprint-route {
  position: relative;
  display: flex;
  align-items: center;
  gap: 13px;
  width: 100%;
  padding: 11px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--paper);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.22s ease, box-shadow 0.22s ease;
}

.footprint-route:hover,
.footprint-route.is-active {
  border-color: var(--forest-3);
  box-shadow: var(--shadow-1);
}

.footprint-route__cover {
  width: 86px;
  height: 66px;
  flex: 0 0 auto;
  overflow: hidden;
  border-radius: 9px;
}

.footprint-route__cover :deep(.smart-image),
.footprint-route__cover :deep(img) {
  height: 100%;
}

.footprint-route__info {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.footprint-route__info span {
  color: var(--muted);
  font-size: 8px;
}

.footprint-route__info strong {
  overflow: hidden;
  margin-top: 2px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.footprint-route__info small {
  margin-top: 5px;
  color: var(--muted);
  font-size: 8px;
}

.footprint-route__info b {
  color: var(--terracotta);
}

.footprint-route__dot {
  width: 7px;
  height: 7px;
  flex: 0 0 auto;
  margin-right: 4px;
  border-radius: 50%;
}

.footprint-aside {
  min-width: 0;
}

.footprint-level {
  padding: 24px;
  border-radius: var(--radius-md);
  background:
    radial-gradient(circle at 100% 0, rgba(201, 167, 93, 0.24), transparent 35%),
    var(--forest);
  color: var(--ivory);
}

.footprint-level .eyebrow {
  color: var(--gold);
}

.footprint-level h2 {
  margin-top: 4px;
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 500;
}

.footprint-level__badge {
  display: inline-flex;
  align-items: center;
  margin-top: 13px;
  padding: 4px 9px;
  border: 1px solid rgba(247, 243, 232, 0.34);
  border-radius: 999px;
  color: var(--gold);
  font-size: 9px;
}

.footprint-level > p {
  margin-top: 17px;
  color: rgba(247, 243, 232, 0.55);
  font-size: 9px;
  line-height: 1.8;
}

.footprint-level > p strong {
  color: var(--ivory);
}

.footprint-level__bar {
  height: 4px;
  margin-top: 15px;
  overflow: hidden;
  border-radius: 99px;
  background: rgba(247, 243, 232, 0.15);
}

.footprint-level__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--terracotta);
}

.footprint-level__labels {
  display: flex;
  justify-content: space-between;
  margin-top: 5px;
  color: rgba(247, 243, 232, 0.36);
  font-size: 7px;
}

.footprint-tip {
  display: flex;
  gap: 9px;
  margin-top: 13px;
  padding: 15px;
  border: 1px solid var(--gold);
  border-radius: 13px;
  background: var(--gold-soft);
}

.footprint-tip svg {
  width: 18px;
  flex: 0 0 auto;
  color: #98762f;
}

.footprint-tip div {
  display: flex;
  flex-direction: column;
}

.footprint-tip strong {
  color: #795a26;
  font-size: 10px;
}

.footprint-tip span {
  margin-top: 2px;
  color: #927444;
  font-size: 8px;
  line-height: 1.6;
}

.footprint-empty {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  margin-top: 13px;
  padding: 16px;
  border: 1px dashed var(--line-dark);
  border-radius: 13px;
}

.footprint-empty > span {
  display: grid;
  width: 27px;
  height: 27px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest);
}

.footprint-empty > span svg {
  width: 13px;
}

.footprint-empty div {
  flex: 1;
}

.footprint-empty strong {
  color: var(--ink);
  font-size: 10px;
}

.footprint-empty p {
  margin-top: 3px;
  color: var(--muted);
  font-size: 8px;
  line-height: 1.7;
}

.footprint-empty button {
  display: grid;
  width: 27px;
  height: 27px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--ivory);
  color: var(--forest);
  cursor: pointer;
}

.footprint-empty button svg {
  width: 13px;
}

@media (max-width: 1000px) {
  .footprint-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .footprints-header {
    padding: 46px 0 42px;
  }
  .footprints-header__inner,
  .footprints-content {
    width: calc(100% - 32px);
  }
  .footprints-header__stamp {
    display: none;
  }
  .footprints-header h1 {
    font-size: 39px;
  }
  .footprints-content {
    padding: 20px 0 calc(var(--mobile-tab-height) + 45px);
  }
  .footprint-stats {
    gap: 10px;
  }
  .footprint-stats :deep(.stat-card) {
    min-height: 120px;
    padding: 16px;
  }
  .footprint-stats :deep(.stat-card__value) {
    font-size: 27px;
  }
  .footprint-map-card {
    margin-top: 10px;
    padding: 16px;
  }
  .footprint-map-head {
    display: block;
  }
  .footprint-map-head h2 {
    font-size: 24px;
  }
  .map-controls {
    margin-top: 12px;
    width: fit-content;
  }
  .footprint-map-wrap :deep(.base-chart) {
    height: 340px !important;
  }
  .map-legend {
    left: 12px;
    right: 12px;
    justify-content: flex-start;
  }
  .map-hint {
    display: none;
  }
  .footprint-map-watermark {
    font-size: 22px;
  }
  .footprint-bottom {
    grid-template-columns: 1fr;
    gap: 25px;
  }
  .footprint-level {
    display: none;
  }
  .footprint-route__cover {
    width: 70px;
    height: 58px;
  }
  .footprint-route__info strong {
    font-size: 14px;
  }
}
</style>
