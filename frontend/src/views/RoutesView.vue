<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Search, RefreshRight, Compass } from '@element-plus/icons-vue'
import RouteCard from '@/components/RouteCard.vue'
import PageLoader from '@/components/PageLoader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { routesApi } from '@/api/routes'
import { topics as topicData } from '@/data/mock'

const route = useRoute()
const router = useRouter()

const filters = reactive({
  keyword: '',
  city: '',
  distance: '',
  duration: '',
  difficulty: '',
  tag: ''
})
const page = ref(1)
const size = ref(9)
const total = ref(0)
const routes = ref([])
const loading = ref(true)
const error = ref('')
const showFilters = ref(false)

const cities = ['杭州', '上海', '北京', '南京', '成都', '西安', '厦门', '青岛', '苏州', '重庆', '广州', '大理', '柳州']
const distances = [
  { value: '1', label: '1 km 内', sub: '一杯咖啡的距离' },
  { value: '3', label: '3 km 内', sub: '刚刚好的午后' },
  { value: '5', label: '5 km 内', sub: '留半天的远足' }
]
const durations = [
  { value: '0-60', label: '1 小时内' },
  { value: '60-120', label: '1–2 小时' },
  { value: '120+', label: '2 小时以上' }
]
const difficulties = ['轻松', '适中', '进阶']
const tags = [
  '历史建筑',
  '湖景',
  '摄影',
  'citywalk',
  '咖啡',
  '探店美食',
  '自然徒步',
  '茶文化',
  '工业风',
  '夜景',
  '建筑美学',
  '市井烟火',
  '艺术',
  '亲子友好'
]
const activeFilterCount = computed(
  () => Object.values(filters).filter((value) => String(value || '').trim()).length
)

function syncFiltersFromQuery() {
  filters.keyword = String(route.query.keyword || '')
  filters.city = String(route.query.city || '')
  filters.distance = String(route.query.distance || '')
  filters.duration = String(route.query.duration || '')
  filters.difficulty = String(route.query.difficulty || '')
  filters.tag = String(route.query.tag || '')
  page.value = Number(route.query.page) || 1
}

function buildQuery() {
  return Object.fromEntries(
    Object.entries({ ...filters, page: page.value, size: size.value }).filter(
      ([, value]) => value !== '' && value !== null && value !== undefined
    )
  )
}

async function loadRoutes() {
  loading.value = true
  error.value = ''
  try {
    const data = await routesApi.search(buildQuery())
    routes.value = data.records || []
    total.value = Number(data.total) || 0
  } catch (err) {
    error.value = err.message || '路线检索失败'
  } finally {
    loading.value = false
  }
}

function applyFilters(resetPage = true) {
  if (resetPage) page.value = 1
  const query = buildQuery()
  delete query.size
  router.replace({ path: '/routes', query })
  loadRoutes()
}

function chooseDistance(value) {
  filters.distance = filters.distance === value ? '' : value
  applyFilters()
}

function resetFilters() {
  Object.assign(filters, { keyword: '', city: '', distance: '', duration: '', difficulty: '', tag: '' })
  page.value = 1
  router.replace({ path: '/routes' })
  loadRoutes()
}

function changePage(value) {
  page.value = value
  applyFilters(false)
  window.scrollTo({ top: 280, behavior: 'smooth' })
}

function removeFilter(key) {
  filters[key] = ''
  applyFilters()
}

onMounted(() => {
  syncFiltersFromQuery()
  loadRoutes()
})
</script>

<template>
  <div class="routes-page">
    <header class="routes-hero">
      <div class="routes-hero__inner">
        <div>
          <span class="eyebrow">Find your way</span>
          <h1 class="display-title">下一段路，<em>想去哪里？</em></h1>
          <p>按距离、心情和主题筛选。城市很大，但总有一段路刚好适合今天。</p>
        </div>
        <div class="routes-hero__stamp">
          <Compass />
          <span>SELECTED<br />WALKS</span>
        </div>
      </div>
    </header>

    <div class="routes-content">
      <section class="filter-panel paper-card">
        <div class="filter-panel__top">
          <div class="filter-search">
            <Search />
            <input
              v-model="filters.keyword"
              placeholder="搜索路线、街区或关键词"
              @keydown.enter="applyFilters"
            />
            <button @click="applyFilters">搜索</button>
          </div>
          <button class="filter-mobile-toggle mobile-only" @click="showFilters = !showFilters">
            筛选
            <span v-if="activeFilterCount">{{ activeFilterCount }}</span>
          </button>
          <button class="filter-reset desktop-only" @click="resetFilters"><RefreshRight /> 重置</button>
        </div>

        <div class="filter-panel__body" :class="{ 'is-open': showFilters }">
          <div class="filter-row">
            <span class="filter-label">距离</span>
            <div class="distance-options">
              <button
                v-for="item in distances"
                :key="item.value"
                class="distance-option"
                :class="{ 'is-active': filters.distance === item.value }"
                @click="chooseDistance(item.value)"
              >
                <strong>{{ item.label }}</strong>
                <small>{{ item.sub }}</small>
              </button>
            </div>
          </div>

          <div class="filter-row filter-row--selects">
            <span class="filter-label">再细一点</span>
            <div class="filter-selects">
              <el-select v-model="filters.city" placeholder="城市" clearable @change="applyFilters">
                <el-option v-for="city in cities" :key="city" :label="city" :value="city" />
              </el-select>
              <el-select v-model="filters.duration" placeholder="预计时长" clearable @change="applyFilters">
                <el-option v-for="item in durations" :key="item.value" :label="item.label" :value="item.value" />
              </el-select>
              <el-select v-model="filters.difficulty" placeholder="难度" clearable @change="applyFilters">
                <el-option v-for="item in difficulties" :key="item" :label="item" :value="item" />
              </el-select>
              <el-select v-model="filters.tag" placeholder="主题标签" clearable @change="applyFilters">
                <el-option v-for="tag in tags" :key="tag" :label="tag" :value="tag" />
              </el-select>
              <button class="filter-reset filter-reset--mobile mobile-only" @click="resetFilters">
                <RefreshRight /> 重置筛选
              </button>
            </div>
          </div>

          <div v-if="activeFilterCount" class="active-filters">
            <span>当前筛选</span>
            <button v-for="(value, key) in filters" v-show="value" :key="key" @click="removeFilter(key)">
              {{ value }} <i>×</i>
            </button>
          </div>
        </div>
      </section>

      <div class="result-head">
        <p>
          找到 <strong>{{ total }}</strong> 条路线
          <span v-if="filters.city"> · {{ filters.city }}</span>
          <span v-if="filters.tag"> · #{{ filters.tag }}</span>
        </p>
        <span class="result-head__sort">按城市热度排序 ↓</span>
      </div>

      <PageLoader v-if="loading" :count="6" />
      <div v-else-if="error" class="routes-state">
        <EmptyState title="这次没有找到方向" :description="error" action-text="重新检索" @action="loadRoutes" />
      </div>
      <div v-else-if="!routes.length" class="routes-state">
        <EmptyState title="没有匹配的路线" description="把距离放远一点，或换一个主题试试。" action-text="清空筛选" @action="resetFilters" />
      </div>
      <template v-else>
        <div class="routes-grid">
          <RouteCard v-for="item in routes" :key="item.id" :route="item" />
        </div>
        <div class="routes-pagination">
          <el-pagination
            background
            layout="prev, pager, next"
            :total="total"
            :page-size="size"
            :current-page="page"
            @current-change="changePage"
          />
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.routes-page {
  min-height: 100vh;
}

.routes-hero {
  position: relative;
  overflow: hidden;
  padding: 70px 0 54px;
  border-bottom: 1px solid var(--line);
  background:
    radial-gradient(circle at 85% 15%, rgba(230, 106, 60, 0.09), transparent 23%),
    linear-gradient(140deg, #f3eee1, #f8f5ec);
}

.routes-hero::after {
  position: absolute;
  top: -140px;
  right: 8%;
  width: 380px;
  height: 380px;
  border: 1px solid rgba(31, 78, 61, 0.08);
  border-radius: 50%;
  content: '';
}

.routes-hero__inner {
  position: relative;
  z-index: 1;
  display: flex;
  width: min(var(--content), calc(100% - 64px));
  align-items: flex-end;
  justify-content: space-between;
  gap: 30px;
  margin: 0 auto;
}

.routes-hero h1 {
  margin-top: 12px;
  color: var(--forest-deep);
  font-size: clamp(38px, 4.5vw, 60px);
}

.routes-hero h1 em {
  color: var(--terracotta);
  font-style: normal;
}

.routes-hero p {
  max-width: 500px;
  margin-top: 13px;
  color: var(--muted);
  font-size: 13px;
}

.routes-hero__stamp {
  display: flex;
  width: 94px;
  height: 94px;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border: 1px solid var(--forest-3);
  border-radius: 50%;
  color: var(--forest);
  transform: rotate(10deg);
}

.routes-hero__stamp svg {
  width: 19px;
}

.routes-hero__stamp span {
  font-size: 6px;
  font-weight: 700;
  letter-spacing: 0.16em;
  line-height: 1.4;
  text-align: center;
}

.routes-content {
  width: min(var(--content), calc(100% - 64px));
  margin: 0 auto;
  padding: 34px 0 100px;
}

.filter-panel {
  padding: 20px 24px;
}

.filter-panel__top {
  display: flex;
  align-items: center;
  gap: 20px;
}

.filter-search {
  display: flex;
  height: 49px;
  flex: 1;
  align-items: center;
  gap: 10px;
  padding: 5px 6px 5px 16px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--ivory);
}

.filter-search svg {
  width: 16px;
  color: var(--forest-3);
}

.filter-search input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--ink);
  font-size: 12px;
}

.filter-search button {
  height: 37px;
  padding: 0 19px;
  border: 0;
  border-radius: 999px;
  background: var(--forest);
  color: var(--paper);
  font-size: 11px;
  font-weight: 650;
  cursor: pointer;
}

.filter-reset {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  cursor: pointer;
}

.filter-reset:hover {
  color: var(--terracotta);
}

.filter-reset svg {
  width: 13px;
}

.filter-panel__body {
  margin-top: 18px;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 22px;
  padding: 15px 0;
  border-top: 1px dashed var(--line);
}

.filter-row:first-child {
  border-top: 1px dashed var(--line);
}

.filter-label {
  width: 48px;
  flex: 0 0 auto;
  color: var(--ink-soft);
  font-size: 11px;
  font-weight: 650;
}

.distance-options {
  display: flex;
  flex: 1;
  gap: 12px;
}

.distance-option {
  display: flex;
  min-width: 150px;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  padding: 10px 14px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: rgba(255, 253, 247, 0.6);
  cursor: pointer;
  transition: all 0.22s ease;
}

.distance-option:hover {
  border-color: var(--forest-3);
}

.distance-option.is-active {
  border-color: var(--forest);
  background: var(--forest-soft);
}

.distance-option strong {
  color: var(--forest-deep);
  font-size: 11px;
}

.distance-option small {
  margin-top: 1px;
  color: var(--muted);
  font-size: 8px;
}

.filter-selects {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: 10px;
}

.filter-selects :deep(.el-select) {
  width: 138px;
}

.filter-selects :deep(.el-select__wrapper) {
  min-height: 36px;
  border-radius: 10px;
  background: var(--ivory);
  font-size: 11px;
}

.active-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
  padding-top: 13px;
  border-top: 1px dashed var(--line);
}

.active-filters > span {
  color: var(--muted);
  font-size: 9px;
}

.active-filters button {
  padding: 4px 9px;
  border: 0;
  border-radius: 999px;
  background: var(--terracotta-soft);
  color: var(--terracotta);
  font-size: 9px;
  cursor: pointer;
}

.active-filters i {
  margin-left: 2px;
  font-style: normal;
}

.result-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 27px 2px 18px;
  color: var(--muted);
  font-size: 11px;
}

.result-head strong {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 17px;
}

.result-head__sort {
  font-size: 9px;
}

.routes-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}

.routes-state {
  min-height: 360px;
  border-radius: var(--radius-md);
  background: rgba(255, 253, 247, 0.6);
}

.routes-pagination {
  display: flex;
  justify-content: center;
  margin-top: 44px;
}

.filter-mobile-toggle {
  display: none;
  height: 40px;
  align-items: center;
  gap: 5px;
  padding: 0 13px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--ivory);
  color: var(--forest);
  font-size: 11px;
}

.filter-mobile-toggle span {
  display: grid;
  width: 16px;
  height: 16px;
  place-items: center;
  border-radius: 50%;
  background: var(--terracotta);
  color: white;
  font-size: 8px;
}

@media (max-width: 960px) {
  .routes-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .routes-hero {
    padding: 45px 0 38px;
  }
  .routes-hero__inner,
  .routes-content {
    width: calc(100% - 32px);
  }
  .routes-hero__stamp {
    display: none;
  }
  .routes-hero h1 {
    font-size: 37px;
  }
  .routes-hero p {
    font-size: 12px;
    line-height: 1.8;
  }
  .routes-content {
    padding: 20px 0 calc(var(--mobile-tab-height) + 45px);
  }
  .filter-panel {
    padding: 14px;
  }
  .filter-panel__top {
    gap: 8px;
  }
  .filter-search {
    height: 43px;
    padding-left: 12px;
  }
  .filter-search button {
    height: 33px;
    padding: 0 14px;
  }
  .filter-mobile-toggle {
    display: inline-flex;
  }
  .filter-panel__body {
    display: none;
  }
  .filter-panel__body.is-open {
    display: block;
  }
  .filter-row {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }
  .filter-label {
    width: auto;
  }
  .distance-options {
    width: 100%;
  }
  .distance-option {
    min-width: 0;
    padding: 9px;
  }
  .distance-option small {
    display: none;
  }
  .filter-selects {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .filter-selects :deep(.el-select) {
    width: 100%;
  }
  .filter-reset--mobile {
    display: inline-flex;
    grid-column: span 2;
    justify-content: center;
    padding: 7px;
  }
  .result-head {
    margin-top: 22px;
  }
  .routes-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .routes-pagination {
    margin-top: 30px;
  }
}
</style>
