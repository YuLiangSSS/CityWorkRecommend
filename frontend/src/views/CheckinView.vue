<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  ArrowLeft,
  Check,
  Compass,
  Location,
  Loading,
  MapLocation,
  Position,
  RefreshRight
} from '@element-plus/icons-vue'
import RouteMap from '@/components/RouteMap.vue'
import PageLoader from '@/components/PageLoader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { routesApi } from '@/api/routes'
import { checkinsApi } from '@/api/checkins'
import { formatDistance, formatDuration } from '@/utils/format'

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const error = ref('')
const detail = ref(null)
const progress = ref({ checkedSpotIds: [], checkedCount: 0, percent: 0 })
const currentLocation = ref(null)
const locating = ref(false)
const locationError = ref('')
const selectedSpotId = ref(null)
const checkinLoading = ref(false)
const demoMode = ref(false)
const recentlyChecked = ref(null)

const checkedSpotIds = computed(() => (progress.value.checkedSpotIds || []).map(Number))
const sortedSpots = computed(() => [...(detail.value?.spots || [])].sort((a, b) => a.order - b.order))
const selectedSpot = computed(
  () => sortedSpots.value.find((spot) => Number(spot.id) === Number(selectedSpotId.value)) || nextSpot.value
)
const nextSpot = computed(
  () => sortedSpots.value.find((spot) => !checkedSpotIds.value.includes(Number(spot.id))) || null
)
const percent = computed(() => {
  const total = sortedSpots.value.length || 1
  return Math.round((checkedSpotIds.value.length / total) * 100)
})

function haversine(lat1, lng1, lat2, lng2) {
  const radius = 6371000
  const toRadians = (value) => (value * Math.PI) / 180
  const dLat = toRadians(lat2 - lat1)
  const dLng = toRadians(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * radius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const distanceToSpot = computed(() => {
  if (!currentLocation.value || !selectedSpot.value) return null
  return haversine(
    currentLocation.value.lat,
    currentLocation.value.lng,
    selectedSpot.value.lat,
    selectedSpot.value.lng
  )
})

const canCheckin = computed(
  () =>
    selectedSpot.value &&
    !checkedSpotIds.value.includes(Number(selectedSpot.value.id)) &&
    distanceToSpot.value !== null &&
    distanceToSpot.value <= 50
)

async function loadData() {
  loading.value = true
  error.value = ''
  try {
    const [routeData, progressData] = await Promise.all([
      routesApi.getDetail(route.params.routeId),
      checkinsApi.routeProgress(route.params.routeId)
    ])
    detail.value = routeData
    progress.value = progressData
    selectedSpotId.value =
      routeData.spots?.find((spot) => !(progressData.checkedSpotIds || []).includes(Number(spot.id)))?.id ||
      routeData.spots?.[0]?.id
  } catch (err) {
    error.value = err.message || '打卡页面暂时无法打开'
  } finally {
    loading.value = false
  }
}

function locate() {
  if (!navigator.geolocation) {
    locationError.value = '当前浏览器不支持定位，可使用下方演示定位。'
    return
  }
  locating.value = true
  locationError.value = ''
  navigator.geolocation.getCurrentPosition(
    (position) => {
      currentLocation.value = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy
      }
      locating.value = false
      ElMessage.success('已获取当前位置')
    },
    () => {
      locating.value = false
      locationError.value = '定位权限未开启，可点击「使用演示定位」继续体验。'
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
  )
}

function useDemoLocation() {
  if (!selectedSpot.value) return
  demoMode.value = true
  currentLocation.value = {
    lat: selectedSpot.value.lat + 0.00008,
    lng: selectedSpot.value.lng + 0.00006,
    accuracy: 8
  }
  locationError.value = ''
  ElMessage.success('已切换到演示定位 · 距目标点约 10 米')
}

async function doCheckin() {
  if (!canCheckin.value) {
    if (distanceToSpot.value === null) ElMessage.warning('请先获取当前位置')
    else if (distanceToSpot.value > 50) ElMessage.warning('还未进入 50 米打卡范围')
    else ElMessage.info('这个点位已经打过卡了')
    return
  }
  checkinLoading.value = true
  try {
    await checkinsApi.create({
      routeId: detail.value.id,
      spotId: selectedSpot.value.id,
      lat: currentLocation.value.lat,
      lng: currentLocation.value.lng,
      accuracy: currentLocation.value.accuracy
    })
    if (!progress.value.checkedSpotIds) progress.value.checkedSpotIds = []
    progress.value.checkedSpotIds.push(selectedSpot.value.id)
    progress.value.checkedCount = progress.value.checkedSpotIds.length
    recentlyChecked.value = selectedSpot.value.id
    ElMessage.success(`已在「${selectedSpot.value.name}」打卡`)
    setTimeout(() => {
      recentlyChecked.value = null
      const next = sortedSpots.value.find(
        (spot) => !progress.value.checkedSpotIds.map(Number).includes(Number(spot.id))
      )
      if (next) selectedSpotId.value = next.id
    }, 1400)
  } catch (err) {
    ElMessage.error(err.message || '打卡失败，请确认定位后重试')
  } finally {
    checkinLoading.value = false
  }
}

function selectSpot(spot) {
  selectedSpotId.value = spot.id
  demoMode.value = false
  currentLocation.value = null
}

onMounted(loadData)
</script>

<template>
  <div class="checkin-page">
    <PageLoader v-if="loading" variant="page" text="正在确认你的位置…" />
    <div v-else-if="error" class="checkin-error">
      <EmptyState title="打卡点暂时找不到" :description="error" action-text="回到路线" @action="router.push('/routes')" />
    </div>
    <template v-else-if="detail">
      <div class="checkin-top">
        <button class="text-link" @click="router.push(`/routes/${detail.id}`)"><ArrowLeft /> 返回路线详情</button>
        <span>{{ detail.city }} · {{ detail.title }}</span>
      </div>

      <div class="checkin-layout">
        <main class="checkin-main">
          <header class="checkin-hero">
            <div class="checkin-hero__copy">
              <span class="eyebrow">Check in</span>
              <h1>到点，<em>打卡。</em></h1>
              <p>到达每个途经点 50 米范围内即可点亮一枚印章。慢慢走，不要为了打卡而赶路。</p>
            </div>
            <div class="checkin-ring" :style="{ '--percent': `${percent * 3.6}deg` }">
              <div><strong>{{ checkedSpotIds.length }}</strong><span>/ {{ sortedSpots.length }}</span><small>已点亮</small></div>
            </div>
          </header>

          <section class="checkin-location paper-card">
            <div class="checkin-location__status">
              <span class="checkin-location__pulse" :class="{ 'is-active': currentLocation }"></span>
              <div>
                <strong>{{ currentLocation ? '位置已获取' : '等待定位' }}</strong>
                <p v-if="currentLocation">当前精度约 {{ currentLocation.accuracy?.toFixed(0) }} 米{{ demoMode ? ' · 演示模式' : '' }}</p>
                <p v-else>开启定位，确认你已走到打卡点附近。</p>
              </div>
              <span v-if="distanceToSpot !== null" class="checkin-location__distance" :class="{ 'is-near': distanceToSpot <= 50 }">
                {{ distanceToSpot < 1000 ? `${distanceToSpot.toFixed(0)} m` : `${(distanceToSpot / 1000).toFixed(1)} km` }}
                <small>距 {{ selectedSpot?.name }}</small>
              </span>
            </div>
            <div class="checkin-location__actions">
              <button class="btn btn--ghost btn--sm" :disabled="locating" @click="locate">
                <Loading v-if="locating" class="is-spinning" /><Position v-else /> {{ locating ? '定位中…' : '获取当前位置' }}
              </button>
              <button class="checkin-location__demo" @click="useDemoLocation">使用演示定位</button>
            </div>
            <p v-if="locationError" class="checkin-location__error">{{ locationError }}</p>
          </section>

          <section class="checkin-spot paper-card">
            <div class="checkin-spot__head">
              <div>
                <span class="eyebrow">Current stop</span>
                <h2>{{ selectedSpot?.name }}</h2>
                <p>{{ selectedSpot?.description }}</p>
              </div>
              <span class="checkin-spot__number">{{ String(selectedSpot?.order || 1).padStart(2, '0') }}</span>
            </div>
            <div class="checkin-spot__meta">
              <span><Location />{{ selectedSpot?.lat?.toFixed(4) }}, {{ selectedSpot?.lng?.toFixed(4) }}</span>
              <span v-if="selectedSpot?.stayMinutes">建议停留 {{ selectedSpot.stayMinutes }} 分钟</span>
            </div>
            <button
              class="checkin-button"
              :class="{ 'is-ready': canCheckin, 'is-done': checkedSpotIds.includes(Number(selectedSpot?.id)) }"
              :disabled="checkinLoading"
              @click="doCheckin"
            >
              <Check v-if="checkedSpotIds.includes(Number(selectedSpot?.id))" />
              <MapLocation v-else />
              <span>
                {{
                  checkedSpotIds.includes(Number(selectedSpot?.id))
                    ? '这个点位已点亮'
                    : canCheckin
                      ? '已完成！点击打卡'
                      : distanceToSpot !== null
                        ? `距离 ${distanceToSpot.toFixed(0)} 米 · 进入 50 米可打卡`
                        : '先获取位置，再打卡'
                }}
              </span>
            </button>
            <p v-if="demoMode" class="checkin-spot__demo-tip">当前为本地演示定位，真实定位需 HTTPS 与浏览器权限。</p>
          </section>

          <section class="checkin-map-section">
            <div class="checkin-section-head">
              <div><span class="eyebrow">On the way</span><h2>整条路线</h2></div>
              <span>{{ detail.spots?.length }} 个打卡点</span>
            </div>
            <RouteMap :spots="detail.spots" :route="detail" :height="360" />
          </section>
        </main>

        <aside class="checkin-aside">
          <div class="checkin-progress paper-card">
            <div class="checkin-progress__head">
              <span>打卡进度</span>
              <strong>{{ percent }}%</strong>
            </div>
            <div class="checkin-progress__bar"><span :style="{ width: `${percent}%` }"></span></div>
            <div class="checkin-list">
              <button
                v-for="(spot, index) in sortedSpots"
                :key="spot.id"
                class="checkin-item"
                :class="{
                  'is-done': checkedSpotIds.includes(Number(spot.id)),
                  'is-current': Number(spot.id) === Number(selectedSpot?.id),
                  'is-just-checked': recentlyChecked === spot.id
                }"
                @click="selectSpot(spot)"
              >
                <span class="checkin-item__dot">
                  <Check v-if="checkedSpotIds.includes(Number(spot.id))" />
                  <template v-else>{{ index + 1 }}</template>
                </span>
                <div><strong>{{ spot.name }}</strong><span>{{ checkedSpotIds.includes(Number(spot.id)) ? '已点亮' : '待打卡' }}</span></div>
                <span class="checkin-item__line" v-if="index < sortedSpots.length - 1"></span>
              </button>
            </div>
            <div v-if="checkedSpotIds.length === sortedSpots.length" class="all-done">
              <span>✦</span>
              <div><strong>整条路线已点亮</strong><p>去生成一张属于你的路线海报吧。</p></div>
              <button @click="router.push(`/routes/${detail.id}`)">去看看</button>
            </div>
          </div>
          <div class="checkin-note">
            <Compass />
            <h3>{{ formatDistance(detail.distance) }} · {{ formatDuration(detail.duration) }}</h3>
            <p>打卡仅作为个人足迹记录。请沿开放道路行走，不要为接近点位进入封闭区域。</p>
            <button class="btn btn--ghost btn--sm btn--block" @click="loadData">
              <RefreshRight /> 刷新打卡状态
            </button>
          </div>
        </aside>
      </div>
    </template>
  </div>
</template>

<style scoped>
.checkin-page {
  min-height: calc(100vh - 76px);
  padding-bottom: 70px;
  background:
    radial-gradient(circle at 88% 5%, rgba(201, 167, 93, 0.1), transparent 23%),
    var(--ivory);
}

.checkin-error {
  width: min(var(--content), calc(100% - 64px));
  margin: 40px auto;
}

.checkin-top {
  display: flex;
  width: min(1100px, calc(100% - 64px));
  align-items: center;
  justify-content: space-between;
  margin: 0 auto;
  padding: 22px 0;
  color: var(--muted);
  font-size: 9px;
}

.checkin-top .text-link {
  border: 0;
  background: transparent;
  cursor: pointer;
}

.checkin-layout {
  display: grid;
  width: min(1100px, calc(100% - 64px));
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 27px;
  margin: 0 auto;
}

.checkin-hero {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 30px;
  padding: 22px 0 27px;
}

.checkin-hero h1 {
  margin-top: 10px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: clamp(42px, 5vw, 60px);
  font-weight: 500;
  line-height: 1.2;
}

.checkin-hero h1 em {
  color: var(--terracotta);
  font-style: normal;
}

.checkin-hero__copy > p {
  max-width: 480px;
  margin-top: 11px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.8;
}

.checkin-ring {
  display: grid;
  width: 116px;
  height: 116px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: conic-gradient(var(--terracotta) var(--percent), var(--line) 0);
  transform: rotate(8deg);
}

.checkin-ring::before {
  position: absolute;
  width: 96px;
  height: 96px;
  border-radius: 50%;
  content: '';
  background: var(--ivory);
}

.checkin-ring > div {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  justify-content: center;
  width: 70px;
  transform: rotate(-8deg);
}

.checkin-ring strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 30px;
  font-weight: 500;
  line-height: 1;
}

.checkin-ring span {
  color: var(--muted);
  font-size: 11px;
}

.checkin-ring small {
  width: 100%;
  color: var(--muted);
  font-size: 7px;
  text-align: center;
}

.checkin-location {
  padding: 17px 20px;
}

.checkin-location__status {
  display: flex;
  align-items: center;
  gap: 10px;
}

.checkin-location__pulse {
  position: relative;
  width: 9px;
  height: 9px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--line-dark);
}

.checkin-location__pulse.is-active {
  background: var(--success);
  box-shadow: 0 0 0 5px rgba(75, 139, 109, 0.12);
}

.checkin-location__status > div {
  flex: 1;
}

.checkin-location__status strong {
  color: var(--ink);
  font-size: 11px;
}

.checkin-location__status p {
  margin-top: 1px;
  color: var(--muted);
  font-size: 8px;
}

.checkin-location__distance {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 500;
  line-height: 1.2;
}

.checkin-location__distance.is-near {
  color: var(--terracotta);
}

.checkin-location__distance small {
  color: var(--muted);
  font-family: var(--font-body);
  font-size: 7px;
  font-weight: 400;
}

.checkin-location__actions {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 13px;
}

.checkin-location__actions .btn svg {
  width: 13px;
}

.checkin-location__actions .is-spinning {
  animation: spin 0.8s linear infinite;
}

.checkin-location__demo {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 8px;
  text-decoration: underline dotted;
  text-underline-offset: 3px;
  cursor: pointer;
}

.checkin-location__error {
  margin-top: 7px;
  color: var(--warning);
  font-size: 8px;
}

.checkin-spot {
  margin-top: 16px;
  padding: 27px;
}

.checkin-spot__head {
  display: flex;
  justify-content: space-between;
  gap: 20px;
}

.checkin-spot__head h2 {
  margin-top: 4px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 31px;
  font-weight: 600;
}

.checkin-spot__head p {
  max-width: 510px;
  margin-top: 7px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.8;
}

.checkin-spot__number {
  color: var(--line-dark);
  font-family: var(--font-display);
  font-size: 48px;
  font-style: italic;
  line-height: 1;
}

.checkin-spot__meta {
  display: flex;
  gap: 18px;
  margin-top: 15px;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
  color: var(--muted);
  font-size: 8px;
}

.checkin-spot__meta span {
  display: flex;
  align-items: center;
  gap: 4px;
}

.checkin-spot__meta svg {
  width: 11px;
}

.checkin-button {
  display: flex;
  width: 100%;
  min-height: 53px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 17px;
  border: 1px dashed var(--line-dark);
  border-radius: 13px;
  background: var(--ivory);
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  cursor: not-allowed;
  transition: all 0.25s ease;
}

.checkin-button svg {
  width: 17px;
}

.checkin-button.is-ready {
  border: 1px solid var(--terracotta);
  background: var(--terracotta);
  color: white;
  cursor: pointer;
  box-shadow: var(--shadow-terracotta);
}

.checkin-button.is-done {
  border: 1px solid var(--forest-3);
  background: var(--forest-soft);
  color: var(--forest);
  cursor: default;
}

.checkin-spot__demo-tip {
  margin-top: 8px;
  color: var(--line-dark);
  font-size: 7px;
  text-align: center;
}

.checkin-section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin: 29px 2px 14px;
}

.checkin-section-head h2 {
  margin-top: 3px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 600;
}

.checkin-section-head > span {
  color: var(--muted);
  font-size: 8px;
}

.checkin-aside {
  min-width: 0;
  padding-top: 22px;
}

.checkin-progress {
  position: sticky;
  top: 98px;
  padding: 22px;
}

.checkin-progress__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--ink-soft);
  font-size: 10px;
  font-weight: 650;
}

.checkin-progress__head strong {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 500;
}

.checkin-progress__bar {
  height: 4px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: 99px;
  background: var(--line);
}

.checkin-progress__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--forest), var(--terracotta));
  transition: width 0.5s var(--ease);
}

.checkin-list {
  margin-top: 16px;
}

.checkin-item {
  position: relative;
  display: flex;
  width: 100%;
  align-items: flex-start;
  gap: 9px;
  padding: 8px 0;
  border: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.checkin-item__dot {
  position: relative;
  z-index: 2;
  display: grid;
  width: 24px;
  height: 24px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid var(--line-dark);
  border-radius: 50%;
  background: var(--paper);
  color: var(--muted);
  font-family: var(--font-display);
  font-size: 9px;
}

.checkin-item__dot svg {
  width: 11px;
}

.checkin-item.is-current .checkin-item__dot {
  border-color: var(--terracotta);
  color: var(--terracotta);
  box-shadow: 0 0 0 3px var(--terracotta-soft);
}

.checkin-item.is-done .checkin-item__dot {
  border-color: var(--forest);
  background: var(--forest);
  color: var(--paper);
}

.checkin-item.is-just-checked .checkin-item__dot {
  animation: pulse-check 0.8s var(--ease);
}

@keyframes pulse-check {
  50% {
    box-shadow: 0 0 0 9px rgba(31, 78, 61, 0.12);
  }
}

.checkin-item div {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding-top: 2px;
}

.checkin-item strong {
  color: var(--ink);
  font-size: 9px;
  font-weight: 600;
}

.checkin-item span {
  color: var(--muted);
  font-size: 7px;
}

.checkin-item.is-done strong {
  color: var(--forest);
}

.checkin-item__line {
  position: absolute;
  top: 30px;
  bottom: -8px;
  left: 11px;
  width: 1px;
  background: var(--line);
}

.checkin-item:last-child .checkin-item__line {
  display: none;
}

.all-done {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 15px;
  padding: 12px;
  border-radius: 10px;
  background: var(--forest-soft);
}

.all-done > span {
  color: var(--terracotta);
}

.all-done div {
  flex: 1;
}

.all-done strong {
  color: var(--forest);
  font-size: 9px;
}

.all-done p {
  color: var(--muted);
  font-size: 7px;
}

.all-done button {
  border: 0;
  background: transparent;
  color: var(--terracotta);
  font-size: 8px;
  cursor: pointer;
}

.checkin-note {
  margin-top: 14px;
  padding: 20px;
  border: 1px dashed var(--line-dark);
  border-radius: 14px;
}

.checkin-note > svg {
  width: 18px;
  color: var(--terracotta);
}

.checkin-note h3 {
  margin-top: 5px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
}

.checkin-note p {
  margin-top: 5px;
  color: var(--muted);
  font-size: 8px;
  line-height: 1.7;
}

.checkin-note .btn {
  margin-top: 12px;
}

.checkin-note .btn svg {
  width: 12px;
}

@media (max-width: 900px) {
  .checkin-layout {
    grid-template-columns: 1fr 260px;
    gap: 20px;
  }
}

@media (max-width: 768px) {
  .checkin-page {
    padding-bottom: calc(var(--mobile-tab-height) + 40px);
  }
  .checkin-top,
  .checkin-layout,
  .checkin-error {
    width: calc(100% - 32px);
  }
  .checkin-top {
    padding: 14px 0;
  }
  .checkin-top > span {
    display: none;
  }
  .checkin-layout {
    display: block;
  }
  .checkin-hero {
    align-items: flex-start;
    padding: 13px 0 18px;
  }
  .checkin-hero h1 {
    font-size: 40px;
  }
  .checkin-ring {
    width: 84px;
    height: 84px;
  }
  .checkin-ring::before {
    width: 70px;
    height: 70px;
  }
  .checkin-ring strong {
    font-size: 22px;
  }
  .checkin-location {
    padding: 14px;
  }
  .checkin-location__distance {
    font-size: 18px;
  }
  .checkin-spot {
    padding: 20px;
  }
  .checkin-spot__head h2 {
    font-size: 26px;
  }
  .checkin-spot__number {
    font-size: 35px;
  }
  .checkin-aside {
    padding-top: 15px;
  }
  .checkin-progress {
    position: static;
  }
  .checkin-note {
    display: none;
  }
}
</style>
