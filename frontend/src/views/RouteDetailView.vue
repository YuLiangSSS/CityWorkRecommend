<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  Star,
  Share,
  Guide,
  Clock,
  Place,
  RefreshRight,
  Location,
  ArrowRight,
  Check,
  Calendar,
  ChatLineRound,
  Warning
} from '@element-plus/icons-vue'
import SmartImage from '@/components/SmartImage.vue'
import RouteMap from '@/components/RouteMap.vue'
import PostCard from '@/components/PostCard.vue'
import SharePosterDialog from '@/components/SharePosterDialog.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import EmptyState from '@/components/EmptyState.vue'
import PageLoader from '@/components/PageLoader.vue'
import { routesApi } from '@/api/routes'
import { communityApi } from '@/api/community'
import { teamsApi } from '@/api/teams'
import { useAuthStore } from '@/stores/auth'
import { difficultyText, formatDistance, formatDuration, formatNumber } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const loading = ref(true)
const error = ref('')
const detail = ref(null)
const relatedPosts = ref([])
const checkinState = ref({ checkedSpotIds: [], checkedCount: 0 })
const relatedTeams = ref([])
const posterOpen = ref(false)
const poster = ref({})
const favoriteLoading = ref(false)
const reportOpen = ref(false)
const reportReason = ref('')
const reportDetail = ref('')
const reportReasons = ['虚假信息', '广告营销', '内容违规', '侵犯隐私', '其他']

const routeId = computed(() => route.params.id)
const navigationUrl = computed(() => {
  if (!detail.value) return '#'
  const spot = detail.value.spots?.[0]
  if (!spot) return '#'
  return `https://uri.amap.com/marker?position=${spot.lng},${spot.lat}&name=${encodeURIComponent(detail.value.title)}&src=citywalk&coordinate=gaode`
})

const progressPercent = computed(() => {
  const total = detail.value?.spots?.length || 1
  return Math.round(((checkinState.value.checkedCount || 0) / total) * 100)
})

async function loadDetail() {
  loading.value = true
  error.value = ''
  try {
    const data = await routesApi.getDetail(routeId.value)
    detail.value = data
    routesApi.trackView(routeId.value)
    const [postResult, checkinResult, teamResult] = await Promise.allSettled([
      communityApi.list({ routeId: routeId.value, page: 1, size: 2 }),
      auth.isLoggedIn ? routesApi.getCheckinState(routeId.value) : Promise.resolve(null),
      teamsApi.list({ routeId: routeId.value, page: 1, size: 2 })
    ])
    relatedPosts.value =
      postResult.status === 'fulfilled' ? postResult.value.records || postResult.value || [] : []
    if (checkinResult.status === 'fulfilled' && checkinResult.value) {
      checkinState.value = checkinResult.value
    }
    relatedTeams.value =
      teamResult.status === 'fulfilled'
        ? (teamResult.value.records || []).filter((team) => ['RECRUITING', 'ONGOING'].includes(team.status))
        : []
  } catch (err) {
    error.value = err.message || '路线暂时找不到'
  } finally {
    loading.value = false
  }
}

async function toggleFavorite() {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  favoriteLoading.value = true
  try {
    if (detail.value.favorited) {
      await routesApi.unfavorite(detail.value.id)
      detail.value.favorited = false
      detail.value.favoriteCount = Math.max(0, detail.value.favoriteCount - 1)
      ElMessage.success('已取消收藏')
    } else {
      await routesApi.favorite(detail.value.id)
      detail.value.favorited = true
      detail.value.favoriteCount += 1
      ElMessage.success('已收藏到我的路线')
    }
  } catch (err) {
    ElMessage.error(err.message || '操作失败')
  } finally {
    favoriteLoading.value = false
  }
}

async function openPoster() {
  try {
    poster.value = await routesApi.getSharePoster(routeId.value)
  } catch {
    poster.value = {}
  }
  posterOpen.value = true
}

function goCreateTeam() {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: `/teams/create?routeId=${detail.value.id}` } })
    return
  }
  router.push({ path: '/teams/create', query: { routeId: detail.value.id } })
}

function goCheckin() {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: `/checkin/${detail.value.id}` } })
    return
  }
  router.push(`/checkin/${detail.value.id}`)
}

async function handleLike(post) {
  if (!auth.isLoggedIn) return router.push({ path: '/login', query: { redirect: route.fullPath } })
  const result = await communityApi.like(post.id)
  post.liked = result.liked
  post.likeCount = result.likeCount ?? post.likeCount + (result.liked ? 1 : -1)
}

async function submitReport() {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  if (!reportReason.value) {
    ElMessage.warning('请选择举报原因')
    return
  }
  try {
    await communityApi.report({
      targetType: 'ROUTE',
      targetId: detail.value.id,
      reason: reportReason.value,
      detail: reportDetail.value
    })
    reportOpen.value = false
    reportReason.value = ''
    reportDetail.value = ''
    ElMessage.success('举报已提交，平台将先进行自动审核')
  } catch (err) {
    ElMessage.error(err.message || '举报提交失败')
  }
}

onMounted(loadDetail)
watch(() => route.params.id, loadDetail)
</script>

<template>
  <div class="route-detail-page">
    <PageLoader v-if="loading" variant="page" text="正在展开这条路的故事…" />
    <div v-else-if="error" class="detail-error">
      <EmptyState title="这条路暂时走不通" :description="error" action-text="返回路线库" @action="router.push('/routes')" />
    </div>

    <template v-else-if="detail">
      <header class="detail-hero">
        <div class="detail-hero__media">
          <SmartImage :src="detail.coverUrl" :alt="detail.title" :seed="detail.id" />
        </div>
        <div class="detail-hero__shade"></div>
        <div class="detail-hero__inner">
          <div class="detail-hero__breadcrumb">
            <RouterLink to="/">首页</RouterLink><span>/</span>
            <RouterLink to="/routes">发现路线</RouterLink><span>/</span>
            <em>{{ detail.city }}</em>
          </div>
          <div class="detail-hero__main">
            <div class="detail-hero__copy">
              <div class="detail-hero__eyebrow">
                <span>{{ detail.city }} · {{ detail.district }}</span>
                <i></i>
                <span>{{ difficultyText(detail.difficultyKey || detail.difficulty) }}</span>
              </div>
              <h1>{{ detail.title }}</h1>
              <p>{{ detail.subtitle }}</p>
              <div class="detail-hero__tags">
                <span v-for="tag in detail.tags" :key="tag" class="chip">{{ tag }}</span>
              </div>
            </div>
            <div class="detail-hero__actions">
              <button class="detail-hero__round" :class="{ 'is-active': detail.favorited }" @click="toggleFavorite">
                <Star />
                <span>{{ detail.favorited ? '已收藏' : '收藏' }}</span>
              </button>
              <button class="detail-hero__round" @click="openPoster">
                <Share />
                <span>分享</span>
              </button>
            </div>
          </div>
          <div class="detail-hero__metrics">
            <div>
              <span class="detail-hero__metric-icon"><Guide /></span>
              <div><strong>{{ formatDistance(detail.distance) }}</strong><small>步行距离</small></div>
            </div>
            <div>
              <span class="detail-hero__metric-icon"><Clock /></span>
              <div><strong>{{ formatDuration(detail.duration) }}</strong><small>预计时长</small></div>
            </div>
            <div>
              <span class="detail-hero__metric-icon"><RefreshRight /></span>
              <div><strong>{{ detail.calories || Math.round(detail.distance * 62) }} kcal</strong><small>大约消耗</small></div>
            </div>
            <div>
              <span class="detail-hero__metric-icon"><Place /></span>
              <div><strong>{{ detail.spots?.length || detail.spotCount }} 站</strong><small>途经点位</small></div>
            </div>
            <div class="detail-hero__rating">
              <span class="detail-hero__rating-star">★</span>
              <strong>{{ detail.rating }}</strong>
              <small>{{ formatNumber(detail.favoriteCount) }} 人收藏</small>
            </div>
          </div>
        </div>
      </header>

      <div class="detail-content">
        <main class="detail-main">
          <section class="detail-story section-block">
            <span class="eyebrow">The story</span>
            <h2>这条路的由来</h2>
            <p>{{ detail.description }}</p>
            <div class="detail-quote">
              <span>“</span>
              <p>{{ detail.summary }}</p>
            </div>
            <div class="detail-tip">
              <span>散步提示</span>
              <p>{{ detail.tips }}</p>
            </div>
          </section>

          <section class="detail-map section-block">
            <div class="detail-block-head">
              <div>
                <span class="eyebrow">The route</span>
                <h2>沿着地图，慢慢走</h2>
              </div>
              <a :href="navigationUrl" target="_blank" rel="noopener" class="text-link">
                <Location /> 高德地图打开 →
              </a>
            </div>
            <RouteMap :spots="detail.spots" :route="detail" :height="420" />
          </section>

          <section class="detail-spots section-block">
            <div class="detail-block-head">
              <div>
                <span class="eyebrow">Waypoints</span>
                <h2>沿途会遇见</h2>
              </div>
              <span class="detail-spots__count">{{ detail.spots?.length }} 个停靠点</span>
            </div>
            <div class="spot-timeline">
              <div v-for="(spot, index) in detail.spots" :key="spot.id" class="spot-item">
                <div class="spot-item__rail">
                  <span class="spot-item__number">{{ String(index + 1).padStart(2, '0') }}</span>
                  <span v-if="index < detail.spots.length - 1" class="spot-item__line"></span>
                </div>
                <div class="spot-item__body">
                  <div class="spot-item__head">
                    <h3>{{ spot.name }}</h3>
                    <span v-if="spot.stayMinutes">建议停留 {{ spot.stayMinutes }} 分钟</span>
                  </div>
                  <p>{{ spot.description }}</p>
                  <span class="spot-item__coord">{{ spot.lat?.toFixed(4) }}, {{ spot.lng?.toFixed(4) }}</span>
                </div>
              </div>
            </div>
          </section>

          <section v-if="relatedPosts.length" class="detail-posts section-block">
            <SectionHeader
              eyebrow="From the walkers"
              title="走过这里的人说"
              subtitle="来自同一段路的真实记录。"
              link-text="更多城市动态"
              link-to="/community"
            />
            <div class="detail-posts__grid">
              <PostCard
                v-for="post in relatedPosts"
                :key="post.id"
                :post="post"
                compact
                @like="handleLike"
              />
            </div>
          </section>
        </main>

        <aside class="detail-aside">
          <div class="action-card paper-card">
            <div class="action-card__head">
              <span class="eyebrow">Ready to walk</span>
              <h3>把这条路，<br />写进你的周末。</h3>
            </div>
            <div v-if="auth.isLoggedIn" class="checkin-progress">
              <div>
                <span>我的打卡进度</span>
                <strong>{{ checkinState.checkedCount || 0 }}/{{ detail.spots?.length }}</strong>
              </div>
              <div class="checkin-progress__bar"><span :style="{ width: `${progressPercent}%` }"></span></div>
            </div>
            <button class="btn btn--accent btn--block" @click="goCreateTeam">
              <Calendar /> 发起组队
            </button>
            <button class="btn btn--ghost btn--block" @click="goCheckin">
              <Check /> 到点打卡
            </button>
            <a :href="navigationUrl" target="_blank" rel="noopener" class="btn btn--soft btn--block">
              <Location /> 一键导航
            </a>
            <button class="action-card__share" @click="openPoster"><Share /> 生成分享海报</button>
            <button class="action-card__report" @click="reportOpen = true"><Warning /> 举报这条路线</button>
            <div class="action-card__meta">
              <span><Star />{{ formatNumber(detail.favoriteCount) }} 收藏</span>
              <span><ChatLineRound />{{ relatedPosts.length }} 条动态</span>
            </div>
          </div>

          <div v-if="relatedTeams.length" class="aside-teams paper-card">
            <div class="aside-teams__head">
              <span>正在组队</span>
              <RouterLink :to="`/teams?routeId=${detail.id}`">全部 →</RouterLink>
            </div>
            <RouterLink v-for="team in relatedTeams" :key="team.id" :to="`/teams/${team.id}`" class="aside-team">
              <SmartImage :src="team.leaderAvatar" :alt="team.leaderName" :seed="team.leaderName" type="avatar" class="aside-team__avatar" />
              <div>
                <strong>{{ team.title }}</strong>
                <span>{{ team.leaderName }} · {{ team.currentMembers }}/{{ team.maxMembers }} 人</span>
              </div>
              <b>→</b>
            </RouterLink>
          </div>

          <div class="aside-note">
            <span>巷游提示</span>
            <p>请跟随开放道路行走，不进入私人区域。天气多变，出发前记得看一眼天空。</p>
          </div>
        </aside>
      </div>

      <div class="detail-mobile-actions mobile-only">
        <button class="detail-mobile-actions__favorite" @click="toggleFavorite">
          <Star :class="{ 'is-active': detail.favorited }" />
        </button>
        <button class="btn btn--ghost btn--sm" @click="openPoster">分享</button>
        <button class="btn btn--accent btn--sm detail-mobile-actions__main" @click="goCreateTeam">发起组队</button>
      </div>

      <SharePosterDialog v-model="posterOpen" :route="detail" :poster="poster" />
    </template>

    <el-dialog v-model="reportOpen" title="举报这条路线" width="440px">
      <div class="route-report-dialog">
        <p>如果这条路线的内容让你觉得不真实或不适，请告诉我们。</p>
        <div class="route-report-reasons">
          <button v-for="reason in reportReasons" :key="reason" :class="{ 'is-active': reportReason === reason }" @click="reportReason = reason">{{ reason }}</button>
        </div>
        <el-input v-model="reportDetail" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="补充说明（可选）" />
      </div>
      <template #footer>
        <button class="btn btn--ghost btn--sm" @click="reportOpen = false">取消</button>
        <button class="btn btn--accent btn--sm" @click="submitReport">提交举报</button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.route-detail-page {
  min-height: 100vh;
}

.detail-error {
  width: min(var(--content), calc(100% - 64px));
  margin: 40px auto 100px;
}

.detail-hero {
  position: relative;
  height: 610px;
  overflow: hidden;
  background: var(--forest-deep);
  color: var(--ivory);
}

.detail-hero__media {
  position: absolute;
  inset: 0;
}

.detail-hero__media :deep(.smart-image),
.detail-hero__media :deep(img) {
  width: 100%;
  height: 100%;
}

.detail-hero__media :deep(img) {
  transform: scale(1.02);
}

.detail-hero__shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(8, 28, 20, 0.15) 0%, rgba(8, 28, 20, 0.28) 38%, rgba(8, 28, 20, 0.88) 100%),
    linear-gradient(90deg, rgba(8, 28, 20, 0.5), transparent 65%);
}

.detail-hero__inner {
  position: relative;
  z-index: 1;
  display: flex;
  width: min(var(--content), calc(100% - 64px));
  height: 100%;
  flex-direction: column;
  justify-content: flex-end;
  margin: 0 auto;
  padding-bottom: 44px;
}

.detail-hero__breadcrumb {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: auto;
  padding-top: 28px;
  color: rgba(247, 243, 232, 0.55);
  font-size: 10px;
}

.detail-hero__breadcrumb a:hover {
  color: var(--ivory);
}

.detail-hero__breadcrumb em {
  color: rgba(247, 243, 232, 0.82);
  font-style: normal;
}

.detail-hero__main {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 30px;
}

.detail-hero__copy {
  max-width: 750px;
}

.detail-hero__eyebrow {
  display: flex;
  align-items: center;
  gap: 10px;
  color: rgba(247, 243, 232, 0.6);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.12em;
}

.detail-hero__eyebrow i {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--terracotta);
}

.detail-hero h1 {
  margin-top: 13px;
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: clamp(42px, 5vw, 66px);
  font-weight: 500;
  line-height: 1.2;
  letter-spacing: 0.01em;
}

.detail-hero__copy > p {
  margin-top: 11px;
  color: rgba(247, 243, 232, 0.66);
  font-size: 14px;
}

.detail-hero__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 16px;
}

.detail-hero__tags .chip {
  border: 1px solid rgba(247, 243, 232, 0.26);
  background: rgba(247, 243, 232, 0.12);
  color: rgba(247, 243, 232, 0.86);
}

.detail-hero__actions {
  display: flex;
  gap: 10px;
  padding-bottom: 6px;
}

.detail-hero__round {
  display: flex;
  width: 58px;
  height: 58px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  border: 1px solid rgba(247, 243, 232, 0.24);
  border-radius: 50%;
  background: rgba(247, 243, 232, 0.09);
  color: var(--ivory);
  font-size: 8px;
  cursor: pointer;
  backdrop-filter: blur(8px);
  transition: background 0.25s ease, border-color 0.25s ease;
}

.detail-hero__round:hover,
.detail-hero__round.is-active {
  border-color: var(--terracotta);
  background: rgba(230, 106, 60, 0.24);
}

.detail-hero__round svg {
  width: 17px;
}

.detail-hero__metrics {
  display: flex;
  align-items: center;
  gap: 35px;
  margin-top: 30px;
  padding-top: 21px;
  border-top: 1px solid rgba(247, 243, 232, 0.16);
}

.detail-hero__metrics > div {
  display: flex;
  align-items: center;
  gap: 10px;
}

.detail-hero__metric-icon {
  display: grid;
  width: 33px;
  height: 33px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid rgba(247, 243, 232, 0.16);
  border-radius: 50%;
  color: var(--gold);
}

.detail-hero__metric-icon svg {
  width: 14px;
}

.detail-hero__metrics div > div {
  display: flex;
  flex-direction: column;
}

.detail-hero__metrics strong {
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 500;
}

.detail-hero__metrics small {
  color: rgba(247, 243, 232, 0.4);
  font-size: 8px;
}

.detail-hero__rating {
  margin-left: auto;
  gap: 6px !important;
}

.detail-hero__rating-star {
  color: var(--gold);
  font-size: 20px;
}

.detail-hero__rating strong {
  font-size: 26px;
}

.detail-hero__rating small {
  display: block;
  max-width: 70px;
  margin-left: 4px;
}

.detail-content {
  display: grid;
  width: min(var(--content), calc(100% - 64px));
  grid-template-columns: minmax(0, 1fr) 310px;
  gap: 54px;
  margin: 0 auto;
  padding: 56px 0 100px;
}

.detail-main {
  min-width: 0;
}

.section-block {
  margin-bottom: 58px;
}

.detail-story .eyebrow,
.detail-block-head .eyebrow {
  font-size: 9px;
}

.detail-story h2,
.detail-block-head h2 {
  margin-top: 7px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 34px;
  font-weight: 600;
  line-height: 1.35;
}

.detail-story > p {
  margin-top: 18px;
  color: var(--ink-soft);
  font-size: 14px;
  line-height: 2.05;
}

.detail-quote {
  display: flex;
  gap: 12px;
  margin: 26px 0;
  padding: 22px 25px;
  border-left: 2px solid var(--terracotta);
  background: linear-gradient(90deg, rgba(230, 106, 60, 0.06), transparent);
}

.detail-quote > span {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 45px;
  line-height: 0.8;
}

.detail-quote p {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 18px;
  line-height: 1.8;
}

.detail-tip {
  display: flex;
  gap: 16px;
  margin-top: 24px;
  padding: 16px 19px;
  border-radius: 14px;
  background: var(--ivory);
}

.detail-tip > span {
  flex: 0 0 auto;
  color: var(--terracotta);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.detail-tip p {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.8;
}

.detail-block-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 23px;
}

.detail-block-head .text-link {
  padding-bottom: 8px;
}

.detail-block-head .text-link svg {
  width: 13px;
}

.detail-spots__count {
  color: var(--muted);
  font-size: 10px;
}

.spot-timeline {
  display: flex;
  flex-direction: column;
}

.spot-item {
  display: flex;
  gap: 20px;
  min-height: 122px;
}

.spot-item__rail {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
}

.spot-item__number {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border: 1px solid var(--line-dark);
  border-radius: 50%;
  background: var(--paper);
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 14px;
  box-shadow: var(--shadow-1);
}

.spot-item__line {
  width: 1px;
  flex: 1;
  margin: 5px 0;
  background: repeating-linear-gradient(180deg, var(--line-dark) 0, var(--line-dark) 3px, transparent 3px, transparent 7px);
}

.spot-item__body {
  flex: 1;
  padding: 7px 0 32px;
  border-bottom: 1px dashed var(--line);
}

.spot-item__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
}

.spot-item__head h3 {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 600;
}

.spot-item__head span {
  color: var(--muted);
  font-size: 9px;
}

.spot-item__body p {
  max-width: 620px;
  margin-top: 6px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.spot-item__coord {
  display: inline-block;
  margin-top: 6px;
  color: var(--line-dark);
  font-family: monospace;
  font-size: 8px;
  letter-spacing: 0.03em;
}

.detail-posts__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.detail-aside {
  min-width: 0;
}

.action-card {
  position: sticky;
  top: 98px;
  padding: 25px;
}

.action-card__head .eyebrow {
  font-size: 8px;
}

.action-card__head h3 {
  margin-top: 8px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 600;
  line-height: 1.45;
}

.checkin-progress {
  margin: 20px 0 18px;
  padding: 13px;
  border-radius: 12px;
  background: var(--ivory);
}

.checkin-progress > div:first-child {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--muted);
  font-size: 9px;
}

.checkin-progress strong {
  color: var(--forest);
  font-size: 11px;
}

.checkin-progress__bar {
  height: 4px;
  margin-top: 7px;
  overflow: hidden;
  border-radius: 99px;
  background: var(--line);
}

.checkin-progress__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--forest), var(--terracotta));
}

.action-card > .btn {
  justify-content: flex-start;
  margin-top: 9px;
  padding-left: 18px;
}

.action-card > .btn svg {
  width: 15px;
}

.action-card__share {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 16px auto 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 10px;
  cursor: pointer;
}

.action-card__share:hover {
  color: var(--terracotta);
}

.action-card__share svg {
  width: 12px;
}

.action-card__report {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 10px auto 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 10px;
  cursor: pointer;
}

.action-card__report:hover {
  color: var(--terracotta);
}

.action-card__report svg {
  width: 12px;
}

.route-report-dialog > p {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.7;
}

.route-report-reasons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin: 13px 0;
}

.route-report-reasons button {
  padding: 6px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
  color: var(--ink-soft);
  font-size: 12px;
  cursor: pointer;
}

.route-report-reasons button.is-active {
  border-color: var(--terracotta);
  background: var(--terracotta-soft);
  color: var(--terracotta);
}

.action-card__meta {
  display: flex;
  justify-content: center;
  gap: 18px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
  color: var(--muted);
  font-size: 8px;
}

.action-card__meta span {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}

.action-card__meta svg {
  width: 10px;
}

.aside-teams {
  margin-top: 16px;
  padding: 20px;
}

.aside-teams__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 11px;
}

.aside-teams__head span {
  color: var(--ink-soft);
  font-size: 11px;
  font-weight: 650;
}

.aside-teams__head a {
  color: var(--muted);
  font-size: 9px;
}

.aside-team {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 0;
  border-top: 1px dashed var(--line);
}

.aside-team__avatar {
  width: 30px;
  height: 30px;
  font-size: 11px;
}

.aside-team div {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.aside-team strong {
  overflow: hidden;
  color: var(--ink);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.aside-team span {
  color: var(--muted);
  font-size: 8px;
}

.aside-team b {
  color: var(--terracotta);
  font-size: 11px;
}

.aside-note {
  margin-top: 16px;
  padding: 18px 20px;
  border: 1px dashed var(--line-dark);
  border-radius: 14px;
}

.aside-note span {
  color: var(--terracotta);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.aside-note p {
  margin-top: 7px;
  color: var(--muted);
  font-size: 9px;
  line-height: 1.8;
}

.detail-mobile-actions {
  display: none;
}

@media (max-width: 1024px) {
  .detail-content {
    gap: 30px;
    grid-template-columns: minmax(0, 1fr) 285px;
  }
  .detail-hero {
    height: 570px;
  }
}

@media (max-width: 768px) {
  .detail-hero {
    height: 530px;
  }
  .detail-hero__inner,
  .detail-content,
  .detail-error {
    width: calc(100% - 32px);
  }
  .detail-hero__inner {
    padding-bottom: 28px;
  }
  .detail-hero__breadcrumb {
    padding-top: 19px;
  }
  .detail-hero__main {
    display: block;
  }
  .detail-hero h1 {
    font-size: 37px;
  }
  .detail-hero__copy > p {
    font-size: 12px;
  }
  .detail-hero__actions {
    position: absolute;
    top: 48px;
    right: 0;
    padding: 0;
  }
  .detail-hero__round {
    width: 47px;
    height: 47px;
    font-size: 7px;
  }
  .detail-hero__round svg {
    width: 14px;
  }
  .detail-hero__metrics {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    margin-top: 20px;
    padding-top: 15px;
  }
  .detail-hero__metrics > div {
    gap: 5px;
  }
  .detail-hero__metric-icon {
    display: none;
  }
  .detail-hero__metrics strong {
    font-size: 13px;
  }
  .detail-hero__metrics small {
    font-size: 7px;
  }
  .detail-hero__rating {
    display: none !important;
  }
  .detail-content {
    display: block;
    padding: 34px 0 calc(var(--mobile-tab-height) + 70px);
  }
  .section-block {
    margin-bottom: 40px;
  }
  .detail-story h2,
  .detail-block-head h2 {
    font-size: 29px;
  }
  .detail-story > p {
    font-size: 13px;
    line-height: 1.95;
  }
  .detail-quote {
    padding: 18px;
  }
  .detail-quote p {
    font-size: 16px;
  }
  .detail-block-head {
    align-items: flex-start;
  }
  .detail-block-head .text-link {
    display: none;
  }
  .spot-item {
    gap: 13px;
  }
  .spot-item__number {
    width: 35px;
    height: 35px;
    font-size: 12px;
  }
  .spot-item__head h3 {
    font-size: 19px;
  }
  .detail-posts__grid {
    grid-template-columns: 1fr;
  }
  .detail-aside {
    display: none;
  }
  .detail-mobile-actions {
    position: fixed;
    z-index: 75;
    right: 14px;
    bottom: calc(var(--mobile-tab-height) + 24px);
    left: 14px;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px;
    border: 1px solid var(--line);
    border-radius: 18px;
    background: rgba(255, 253, 247, 0.94);
    box-shadow: 0 10px 30px rgba(20, 44, 32, 0.15);
    backdrop-filter: blur(14px);
  }
  .detail-mobile-actions__favorite {
    display: grid;
    width: 40px;
    height: 40px;
    flex: 0 0 auto;
    place-items: center;
    border: 0;
    background: transparent;
    color: var(--forest);
  }
  .detail-mobile-actions__favorite svg {
    width: 19px;
  }
  .detail-mobile-actions__favorite svg.is-active {
    color: var(--terracotta);
    fill: var(--terracotta);
  }
  .detail-mobile-actions__main {
    flex: 1;
  }
}
</style>
