<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Plus, Search, UserFilled, Compass } from '@element-plus/icons-vue'
import SmartImage from '@/components/SmartImage.vue'
import TeamCard from '@/components/TeamCard.vue'
import PageLoader from '@/components/PageLoader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { teamsApi } from '@/api/teams'
import { routesApi } from '@/api/routes'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const activeStatus = ref('')
const city = ref('')
const keyword = ref('')
const teams = ref([])
const routes = ref([])
const loading = ref(true)
const error = ref('')
const page = ref(1)
const total = ref(0)
const size = 9

const statusTabs = [
  { value: '', label: '全部队伍', sub: 'All' },
  { value: 'RECRUITING', label: '招募中', sub: 'Open' },
  { value: 'ONGOING', label: '正在走', sub: 'Walking' },
  { value: 'FINISHED', label: '已结束', sub: 'Past' }
]

const filteredTeams = computed(() => {
  if (!keyword.value.trim()) return teams.value
  const query = keyword.value.toLowerCase()
  return teams.value.filter((team) =>
    [team.title, team.routeTitle, team.leaderName, team.city].join(' ').toLowerCase().includes(query)
  )
})

async function loadTeams() {
  loading.value = true
  error.value = ''
  try {
    const [teamData, routeData] = await Promise.all([
      teamsApi.list({
        status: activeStatus.value || undefined,
        city: city.value || undefined,
        routeId: route.query.routeId,
        page: page.value,
        size
      }),
      routes.value.length ? Promise.resolve({ records: routes.value }) : routesApi.search({ page: 1, size: 30 })
    ])
    teams.value = teamData.records || []
    total.value = teamData.total || teams.value.length
    routes.value = routeData.records || routes.value
  } catch (err) {
    error.value = err.message || '组队大厅暂时无法进入'
  } finally {
    loading.value = false
  }
}

function setStatus(value) {
  activeStatus.value = value
  page.value = 1
  loadTeams()
}

function goCreate() {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: '/teams/create' } })
    return
  }
  router.push('/teams/create')
}

function clearRouteFilter() {
  router.replace({ path: '/teams' })
  loadTeams()
}

watch(
  () => route.query.routeId,
  () => {
    page.value = 1
    loadTeams()
  }
)

onMounted(loadTeams)
</script>

<template>
  <div class="teams-page">
    <header class="teams-hero">
      <div class="teams-hero__inner">
        <div class="teams-hero__copy">
          <span class="eyebrow">Walk together</span>
          <h1 class="display-title">有人同路，<br /><em>风景会多一倍。</em></h1>
          <p>选一条路线，发起一次不赶时间的相遇。认识新朋友，也从别人的眼睛里重新看见这座城。</p>
          <div class="teams-hero__actions">
            <button class="btn btn--accent" @click="goCreate"><Plus /> 发起组队</button>
            <a href="#team-list" class="btn teams-hero__ghost">看看大家在走哪</a>
          </div>
        </div>
        <div class="teams-hero__visual">
          <div class="teams-hero__image teams-hero__image--one">
            <SmartImage src="/covers/wukang.svg" alt="梧桐树下的同行者" seed="team-one" />
          </div>
          <div class="teams-hero__image teams-hero__image--two">
            <SmartImage src="/covers/longjing.svg" alt="茶山徒步" seed="team-two" />
          </div>
          <div class="teams-hero__badge">
            <span><UserFilled /></span>
            <div><strong>3–6 人</strong><small>刚刚好的小队</small></div>
          </div>
          <div class="teams-hero__note">
            <span>信用契约</span>
            <strong>认真赴约，<br />是巷游的浪漫。</strong>
          </div>
        </div>
      </div>
    </header>

    <div id="team-list" class="teams-content">
      <div class="teams-toolbar">
        <div class="status-tabs">
          <button
            v-for="tab in statusTabs"
            :key="tab.value"
            class="status-tab"
            :class="{ 'is-active': activeStatus === tab.value }"
            @click="setStatus(tab.value)"
          >
            <strong>{{ tab.label }}</strong>
            <small>{{ tab.sub }}</small>
          </button>
        </div>
        <div class="teams-toolbar__filters">
          <el-select v-model="city" placeholder="选择城市" clearable @change="loadTeams">
            <el-option label="全部城市" value="" />
            <el-option label="杭州" value="杭州" />
            <el-option label="上海" value="上海" />
          </el-select>
          <div class="teams-search">
            <Search />
            <input v-model="keyword" placeholder="搜索队伍" />
          </div>
        </div>
      </div>

      <div v-if="route.query.routeId" class="route-filter-tip">
        <Compass />
        正在查看这条路线上的队伍
        <button @click="clearRouteFilter">查看全部</button>
      </div>

      <PageLoader v-if="loading" :count="6" />
      <div v-else-if="error" class="teams-state">
        <EmptyState title="大厅暂时有点安静" :description="error" action-text="再试一次" @action="loadTeams" />
      </div>
      <div v-else-if="!filteredTeams.length" class="teams-state">
        <EmptyState
          title="还没有合适的队伍"
          description="要不要成为第一个发起的人？选一条喜欢的路，等队友慢慢出现。"
          action-text="发起一个队伍"
          @action="goCreate"
        />
      </div>
      <template v-else>
        <div class="teams-grid">
          <TeamCard v-for="team in filteredTeams" :key="team.id" :team="team" />
        </div>
        <p class="teams-count">共 {{ total }} 支队伍，每一支都在等一个刚好同路的人。</p>
      </template>

      <div class="teams-cta">
        <div>
          <span class="eyebrow">Start a walk</span>
          <h2>没有看到想走的路线？<br />那就自己发起一段。</h2>
        </div>
        <button class="btn btn--accent" @click="goCreate">发起组队 <span>→</span></button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.teams-page {
  min-height: 100vh;
}

.teams-hero {
  position: relative;
  overflow: hidden;
  padding: 70px 0 78px;
  background:
    radial-gradient(circle at 15% 40%, rgba(201, 167, 93, 0.12), transparent 28%),
    var(--ivory-deep);
}

.teams-hero::before {
  position: absolute;
  right: 5%;
  bottom: -100px;
  width: 520px;
  height: 520px;
  border: 1px solid rgba(31, 78, 61, 0.08);
  border-radius: 50%;
  content: '';
}

.teams-hero__inner {
  position: relative;
  z-index: 1;
  display: grid;
  width: min(var(--content), calc(100% - 64px));
  grid-template-columns: minmax(0, 1fr) 380px;
  align-items: center;
  gap: 70px;
  margin: 0 auto;
}

.teams-hero__copy h1 {
  margin-top: 12px;
  color: var(--forest-deep);
  font-size: clamp(42px, 5vw, 64px);
}

.teams-hero__copy h1 em {
  color: var(--terracotta);
  font-style: normal;
}

.teams-hero__copy > p {
  max-width: 490px;
  margin-top: 17px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.9;
}

.teams-hero__actions {
  display: flex;
  gap: 10px;
  margin-top: 27px;
}

.teams-hero__ghost {
  background: transparent;
  color: var(--forest);
  border-color: var(--line-dark);
}

.teams-hero__visual {
  position: relative;
  height: 360px;
}

.teams-hero__image {
  position: absolute;
  overflow: hidden;
  box-shadow: var(--shadow-3);
}

.teams-hero__image :deep(.smart-image),
.teams-hero__image :deep(img) {
  height: 100%;
}

.teams-hero__image--one {
  top: 0;
  right: 30px;
  width: 265px;
  height: 300px;
  border-radius: 130px 130px 18px 18px;
  transform: rotate(3deg);
}

.teams-hero__image--two {
  bottom: 0;
  left: 10px;
  width: 160px;
  height: 190px;
  border: 4px solid var(--ivory);
  border-radius: 14px;
  transform: rotate(-5deg);
}

.teams-hero__badge {
  position: absolute;
  right: 0;
  bottom: 1px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 11px 15px;
  border-radius: 14px;
  background: var(--paper);
  box-shadow: var(--shadow-2);
}

.teams-hero__badge > span {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest);
}

.teams-hero__badge svg {
  width: 15px;
}

.teams-hero__badge div {
  display: flex;
  flex-direction: column;
}

.teams-hero__badge strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 16px;
  line-height: 1.2;
}

.teams-hero__badge small {
  color: var(--muted);
  font-size: 8px;
}

.teams-hero__note {
  position: absolute;
  top: 26px;
  left: 0;
  padding: 10px 14px;
  border-left: 2px solid var(--terracotta);
  color: var(--forest-deep);
}

.teams-hero__note span {
  color: var(--terracotta);
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.teams-hero__note strong {
  display: block;
  margin-top: 3px;
  font-family: var(--font-display);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.55;
}

.teams-content {
  width: min(var(--content), calc(100% - 64px));
  margin: 0 auto;
  padding: 39px 0 100px;
}

.teams-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  margin-bottom: 29px;
}

.status-tabs {
  display: flex;
  gap: 5px;
  padding: 5px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
}

.status-tab {
  display: flex;
  min-width: 105px;
  flex-direction: column;
  align-items: flex-start;
  padding: 8px 16px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  transition: background 0.25s ease, color 0.25s ease;
}

.status-tab.is-active {
  background: var(--forest);
  color: var(--paper);
}

.status-tab strong {
  font-size: 11px;
  font-weight: 650;
}

.status-tab small {
  font-size: 7px;
  letter-spacing: 0.1em;
  opacity: 0.5;
}

.teams-toolbar__filters {
  display: flex;
  align-items: center;
  gap: 9px;
}

.teams-toolbar__filters :deep(.el-select) {
  width: 120px;
}

.teams-toolbar__filters :deep(.el-select__wrapper) {
  min-height: 38px;
  border-radius: 999px;
  background: var(--paper);
  font-size: 10px;
}

.teams-search {
  display: flex;
  height: 38px;
  align-items: center;
  gap: 6px;
  padding: 0 13px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
}

.teams-search svg {
  width: 13px;
  color: var(--muted);
}

.teams-search input {
  width: 105px;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: 10px;
}

.route-filter-tip {
  display: flex;
  align-items: center;
  gap: 7px;
  margin-bottom: 20px;
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--forest-soft);
  color: var(--forest);
  font-size: 10px;
}

.route-filter-tip svg {
  width: 13px;
}

.route-filter-tip button {
  margin-left: auto;
  border: 0;
  background: transparent;
  color: var(--terracotta);
  font-size: 9px;
  cursor: pointer;
}

.teams-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}

.teams-state {
  min-height: 380px;
  border-radius: var(--radius-md);
  background: rgba(255, 253, 247, 0.6);
}

.teams-count {
  margin-top: 24px;
  color: var(--muted);
  font-size: 9px;
  text-align: center;
}

.teams-cta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  margin-top: 70px;
  padding: 34px 40px;
  border-radius: var(--radius-lg);
  background:
    radial-gradient(circle at 85% 20%, rgba(201, 167, 93, 0.25), transparent 25%),
    var(--forest);
  color: var(--ivory);
}

.teams-cta h2 {
  margin-top: 8px;
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 27px;
  font-weight: 500;
  line-height: 1.5;
}

.teams-cta .eyebrow {
  color: var(--gold);
}

.teams-cta .btn {
  flex: 0 0 auto;
}

@media (max-width: 1000px) {
  .teams-hero__inner {
    grid-template-columns: 1fr 300px;
    gap: 30px;
  }
  .teams-hero__image--one {
    width: 220px;
    height: 270px;
    right: 0;
  }
  .teams-hero__image--two {
    width: 130px;
    height: 160px;
  }
  .teams-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .teams-hero {
    padding: 45px 0 54px;
  }
  .teams-hero__inner,
  .teams-content {
    width: calc(100% - 32px);
  }
  .teams-hero__inner {
    display: block;
  }
  .teams-hero__visual {
    display: none;
  }
  .teams-hero__copy h1 {
    font-size: 40px;
  }
  .teams-hero__copy > p {
    font-size: 12px;
  }
  .teams-hero__actions {
    margin-top: 22px;
  }
  .teams-hero__actions .btn {
    min-height: 42px;
    padding: 0 17px;
    font-size: 11px;
  }
  .teams-content {
    padding: 22px 0 calc(var(--mobile-tab-height) + 48px);
  }
  .teams-toolbar {
    display: block;
    margin-bottom: 20px;
  }
  .status-tabs {
    overflow-x: auto;
    justify-content: flex-start;
  }
  .status-tab {
    min-width: 87px;
    padding: 7px 13px;
  }
  .teams-toolbar__filters {
    margin-top: 11px;
  }
  .teams-toolbar__filters :deep(.el-select) {
    width: 110px;
  }
  .teams-search {
    flex: 1;
  }
  .teams-search input {
    width: 100%;
  }
  .teams-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  .teams-cta {
    display: block;
    margin-top: 45px;
    padding: 26px 23px;
  }
  .teams-cta h2 {
    font-size: 23px;
  }
  .teams-cta .btn {
    width: 100%;
    margin-top: 18px;
  }
}
</style>
