<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ArrowLeft,
  Calendar,
  ChatDotRound,
  Check,
  Close,
  Location,
  Star,
  UserFilled,
  Warning,
  SwitchButton
} from '@element-plus/icons-vue'
import SmartImage from '@/components/SmartImage.vue'
import EmptyState from '@/components/EmptyState.vue'
import PageLoader from '@/components/PageLoader.vue'
import { teamsApi } from '@/api/teams'
import { useAuthStore } from '@/stores/auth'
import { formatDate, statusText } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const loading = ref(true)
const error = ref('')
const team = ref(null)
const activeTab = ref('overview')
const joinOpen = ref(false)
const joinMessage = ref('')
const submitting = ref(false)
const reviewOpen = ref(false)
const reviewTarget = ref(null)
const reviewForm = reactive({ rating: 5, content: '' })

const currentUserId = computed(() => Number(auth.currentUser?.id))
const isLeader = computed(() => team.value && Number(team.value.leaderId) === currentUserId.value)
const myMembership = computed(() =>
  team.value?.members?.find((member) => Number(member.userId) === currentUserId.value)
)
const isMember = computed(() => Boolean(myMembership.value) || isLeader.value)
const canJoin = computed(
  () => auth.isLoggedIn && !isMember.value && !team.value?.pending && ['RECRUITING', 'FULL'].includes(team.value?.status)
)
const statusIndex = computed(() => {
  const map = { RECRUITING: 0, FULL: 0, ONGOING: 1, FINISHED: 2, DISSOLVED: 2 }
  return map[team.value?.status] ?? 0
})
const tabs = computed(() => [
  { key: 'overview', label: '队伍介绍' },
  { key: 'members', label: `成员 ${team.value?.members?.length || 0}` },
  ...(isLeader.value ? [{ key: 'applications', label: `入队申请 ${team.value?.applications?.length || 0}` }] : []),
  { key: 'reviews', label: `队伍评价 ${team.value?.reviews?.length || 0}` }
])

function goUser(id) {
  if (id) router.push(`/users/${id}`)
}

async function loadTeam() {
  loading.value = true
  error.value = ''
  try {
    const [teamData, reviewsData] = await Promise.all([
      teamsApi.detail(route.params.id),
      teamsApi.reviews(route.params.id).catch(() => [])
    ])
    team.value = teamData
    team.value.reviews = reviewsData || team.value.reviews || []
    if (isLeader.value) {
      try {
        team.value.applications = await teamsApi.applications(route.params.id)
      } catch {
        team.value.applications = team.value.applications || []
      }
    }
  } catch (err) {
    error.value = err.message || '队伍不存在或已解散'
  } finally {
    loading.value = false
  }
}

async function submitJoin() {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  submitting.value = true
  try {
    await teamsApi.join(team.value.id, joinMessage.value)
    joinOpen.value = false
    ElMessage.success('申请已发送，等待队长确认')
    await loadTeam()
  } catch (err) {
    ElMessage.error(err.message || '申请失败')
  } finally {
    submitting.value = false
  }
}

async function handleApplication(application, approve) {
  let reason = ''
  if (!approve) {
    try {
      const result = await ElMessageBox.prompt('请简单说明拒绝原因，会同步给申请人。', '拒绝入队申请', {
        inputPlaceholder: '例如：本次人数已满',
        confirmButtonText: '确认拒绝',
        cancelButtonText: '取消'
      })
      reason = result.value
    } catch {
      return
    }
  }
  try {
    await teamsApi.approve(team.value.id, application.id, approve, reason)
    ElMessage.success(approve ? '已通过申请' : '已拒绝申请')
    await loadTeam()
  } catch (err) {
    ElMessage.error(err.message || '审批失败')
  }
}

async function changeTeamStatus(action) {
  try {
    const labels = { start: '开始行程', finish: '结束行程', dissolve: '解散队伍' }
    if (action === 'dissolve') {
      const { value } = await ElMessageBox.prompt('解散后契约金将全额退回，请填写解散原因。', '解散队伍', {
        confirmButtonText: '确认解散',
        cancelButtonText: '再想想',
        inputPlaceholder: '例如：天气原因，改期'
      })
      await teamsApi.dissolve(team.value.id, value)
    } else {
      await ElMessageBox.confirm(`确认要${labels[action]}吗？`, '操作确认', {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await teamsApi[action](team.value.id)
    }
    ElMessage.success(`${labels[action]}成功`)
    await loadTeam()
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') ElMessage.error(err.message || '操作失败')
  }
}

async function leaveTeam() {
  try {
    await ElMessageBox.confirm('出发前 24 小时内退出将影响信用分，确认退出队伍吗？', '退出队伍', {
      confirmButtonText: '确认退出',
      cancelButtonText: '留下',
      type: 'warning'
    })
    await teamsApi.leave(team.value.id)
    ElMessage.success('已退出队伍')
    await loadTeam()
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') ElMessage.error(err.message || '退出失败')
  }
}

function openReview(member) {
  if (!auth.isLoggedIn) return router.push({ path: '/login', query: { redirect: route.fullPath } })
  reviewTarget.value = member
  reviewForm.rating = 5
  reviewForm.content = ''
  reviewOpen.value = true
}

async function submitReview() {
  if (!reviewForm.content.trim()) {
    ElMessage.warning('写一句想对队友说的话')
    return
  }
  submitting.value = true
  try {
    await teamsApi.review(team.value.id, {
      targetUserId: reviewTarget.value.userId,
      targetName: reviewTarget.value.nickname,
      rating: reviewForm.rating,
      content: reviewForm.content
    })
    reviewOpen.value = false
    ElMessage.success('评价已记录，谢谢你认真写完这段路')
    await loadTeam()
  } catch (err) {
    ElMessage.error(err.message || '评价失败')
  } finally {
    submitting.value = false
  }
}

function goChat() {
  if (!isMember.value) {
    ElMessage.info('加入队伍后才能进入群聊')
    return
  }
  router.push(`/teams/${team.value.id}/chat`)
}

onMounted(loadTeam)
</script>

<template>
  <div class="team-detail-page">
    <PageLoader v-if="loading" variant="page" text="正在集合队友…" />
    <div v-else-if="error" class="team-error">
      <EmptyState title="队伍暂时找不到" :description="error" action-text="回到组队大厅" @action="router.push('/teams')" />
    </div>

    <template v-else-if="team">
      <header class="team-hero">
        <div class="team-hero__bg">
          <SmartImage :src="team.routeCover" :alt="team.routeTitle" :seed="team.routeId" />
        </div>
        <div class="team-hero__shade"></div>
        <div class="team-hero__inner">
          <button class="team-hero__back" @click="router.push('/teams')"><ArrowLeft /> 组队大厅</button>
          <div class="team-hero__content">
            <div class="team-hero__copy">
              <div class="team-hero__badges">
                <span class="team-status" :class="`is-${team.status?.toLowerCase()}`"><i></i>{{ statusText(team.status) }}</span>
                <span class="team-hero__city">{{ team.city }}</span>
              </div>
              <h1>{{ team.title }}</h1>
              <p>{{ team.routeTitle }}</p>
              <div class="team-hero__meta">
                <span><Calendar />{{ formatDate(team.startTime, true) }}</span>
                <span><Location />{{ team.meetingPoint }}</span>
                <span><UserFilled />{{ team.currentMembers }}/{{ team.maxMembers }} 人</span>
              </div>
            </div>
            <div class="team-hero__leader" @click="goUser(team.leaderId)">
              <SmartImage :src="team.leaderAvatar" :alt="team.leaderName" :seed="team.leaderName" type="avatar" class="team-hero__avatar" />
              <div>
                <span>发起人</span>
                <strong>{{ team.leaderName }}</strong>
                <small>信用 {{ team.leaderCredit }} · 队长</small>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div class="team-content">
        <main class="team-main">
          <div class="team-tabs">
            <button
              v-for="tab in tabs"
              :key="tab.key"
              :class="{ 'is-active': activeTab === tab.key }"
              @click="activeTab = tab.key"
            >
              {{ tab.label }}
            </button>
          </div>

          <section v-if="activeTab === 'overview'" class="team-overview">
            <div class="team-story paper-card">
              <span class="eyebrow">About this walk</span>
              <h2>这次，我们怎么走</h2>
              <p>{{ team.description }}</p>
              <div class="team-story__info">
                <div><span>集合地点</span><strong>{{ team.meetingPoint }}</strong><small>{{ team.meetingLat }}, {{ team.meetingLng }}</small></div>
                <div><span>契约金</span><strong>{{ team.contractFrozen }} 信用分</strong><small>完成行程后退还</small></div>
                <div><span>路线</span><strong>{{ team.routeTitle }}</strong><small>查看路线详情</small></div>
              </div>
              <RouterLink :to="`/routes/${team.routeId}`" class="text-link">看完整路线 →</RouterLink>
            </div>

            <div class="team-flow paper-card">
              <span class="eyebrow">Timeline</span>
              <h2>行程进度</h2>
              <div class="flow-steps" :style="{ '--active-step': statusIndex }">
                <div class="flow-step" :class="{ 'is-active': statusIndex >= 0 }">
                  <span>01</span><div><strong>集合招募</strong><small>等人齐，也等心情</small></div>
                </div>
                <div class="flow-step" :class="{ 'is-active': statusIndex >= 1 }">
                  <span>02</span><div><strong>一起出发</strong><small>沿着路线慢慢走</small></div>
                </div>
                <div class="flow-step" :class="{ 'is-active': statusIndex >= 2 }">
                  <span>03</span><div><strong>行程结束</strong><small>交换一段记忆</small></div>
                </div>
              </div>
            </div>

            <div class="team-members-preview paper-card">
              <div class="team-members-preview__head">
                <div><span class="eyebrow">The people</span><h2>已经同路的人</h2></div>
                <button class="text-link" @click="activeTab = 'members'">查看全部 →</button>
              </div>
              <div class="member-row">
                <div v-for="member in team.members" :key="member.id" class="member-mini" @click="goUser(member.userId)">
                  <SmartImage :src="member.avatar" :alt="member.nickname" :seed="member.nickname" type="avatar" class="member-mini__avatar" />
                  <strong>{{ member.nickname }}</strong>
                  <span>{{ member.role === 'LEADER' ? '队长' : '队员' }}</span>
                </div>
                <div v-if="canJoin" class="member-mini member-mini--empty" @click="joinOpen = true">
                  <span>+</span><strong>等你加入</strong>
                </div>
              </div>
            </div>
          </section>

          <section v-else-if="activeTab === 'members'" class="team-members">
            <div class="members-grid">
              <article v-for="member in team.members" :key="member.id" class="member-card paper-card">
                <SmartImage :src="member.avatar" :alt="member.nickname" :seed="member.nickname" type="avatar" class="member-card__avatar" />
                <div class="member-card__info" @click="goUser(member.userId)">
                  <div><strong>{{ member.nickname }}</strong><span>{{ member.role === 'LEADER' ? '队长' : '队员' }}</span></div>
                  <small>信用分 {{ member.credit }} · 加入于 {{ formatDate(member.joinedAt) }}</small>
                </div>
                <button
                  v-if="team.status === 'FINISHED' && isMember && Number(member.userId) !== currentUserId"
                  class="btn btn--sm btn--ghost member-card__review"
                  @click="openReview(member)"
                >
                  <Star /> 互评
                </button>
              </article>
            </div>
            <div v-if="!team.members?.length" class="empty-block"><EmptyState title="还没有队友" description="分享给第一位同路的人吧。" compact /></div>
            <button v-if="canJoin" class="btn btn--accent join-float" @click="joinOpen = true">申请加入这个队伍</button>
          </section>

          <section v-else-if="activeTab === 'applications'" class="team-applications">
            <div v-if="team.applications?.length" class="application-list">
              <article v-for="application in team.applications" :key="application.id" class="application-card paper-card">
                <SmartImage :src="application.avatar" :alt="application.nickname" :seed="application.nickname" type="avatar" class="application-card__avatar" />
                <div class="application-card__body">
                  <div><strong>{{ application.nickname }}</strong><span>信用 {{ application.credit }}</span></div>
                  <p>{{ application.message || '想加入这次散步。' }}</p>
                  <small>申请于 {{ formatDate(application.createdAt, true) }}</small>
                </div>
                <div class="application-card__actions">
                  <button class="app-action app-action--approve" @click="handleApplication(application, true)"><Check /> 通过</button>
                  <button class="app-action app-action--reject" @click="handleApplication(application, false)"><Close /> 拒绝</button>
                </div>
              </article>
            </div>
            <div v-else class="empty-block">
              <EmptyState title="暂时没有新的申请" description="招募中的队伍会被更多人看见，耐心等一会儿。" compact />
            </div>
          </section>

          <section v-else class="team-reviews">
            <div v-if="team.reviews?.length" class="review-list">
              <article v-for="review in team.reviews" :key="review.id" class="review-card paper-card">
                <div class="review-card__head">
                  <div>
                    <strong>{{ review.fromName }}</strong>
                    <span>评价了 {{ review.targetName }}</span>
                  </div>
                  <div class="review-stars">
                    <Star v-for="star in 5" :key="star" :class="{ 'is-filled': star <= review.rating }" />
                  </div>
                </div>
                <p>{{ review.content }}</p>
                <small>{{ formatDate(review.createdAt, true) }}</small>
              </article>
            </div>
            <div v-else class="empty-block">
              <EmptyState title="这一页还没有故事" description="行程结束后，和队友交换一句真心话。" compact />
            </div>
          </section>
        </main>

        <aside class="team-aside">
          <div class="team-action-card paper-card">
            <div class="team-action-card__top">
              <div class="team-count">
                <strong>{{ team.currentMembers }}</strong><span>/{{ team.maxMembers }} 人</span>
              </div>
              <span class="team-action-card__remain">{{ Math.max(0, team.maxMembers - team.currentMembers) }} 个空位</span>
            </div>
            <div class="team-progress"><span :style="{ width: `${Math.min(100, (team.currentMembers / team.maxMembers) * 100)}%` }"></span></div>
            <p class="team-action-card__status"><i></i>{{ statusText(team.status) }} · {{ formatDate(team.startTime, true) }}</p>
            <template v-if="isLeader">
              <button v-if="['RECRUITING', 'FULL'].includes(team.status)" class="btn btn--accent btn--block" @click="changeTeamStatus('start')">开始行程</button>
              <button v-if="team.status === 'ONGOING'" class="btn btn--accent btn--block" @click="changeTeamStatus('finish')">结束行程</button>
              <button class="btn btn--ghost btn--block" @click="changeTeamStatus('dissolve')"><Warning /> 解散队伍</button>
              <button class="btn btn--soft btn--block" @click="goChat"><ChatDotRound /> 进入群聊</button>
            </template>
            <template v-else-if="isMember">
              <button class="btn btn--accent btn--block" @click="goChat"><ChatDotRound /> 进入群聊</button>
              <button class="btn btn--ghost btn--block" @click="leaveTeam"><SwitchButton /> 退出队伍</button>
            </template>
            <template v-else>
              <button class="btn btn--accent btn--block" :disabled="!canJoin" @click="joinOpen = true">
                {{ team.pending ? '入队申请审核中' : team.status === 'RECRUITING' || team.status === 'FULL' ? '申请加入' : '报名已结束' }}
              </button>
              <button class="btn btn--ghost btn--block" @click="goChat"><ChatDotRound /> 查看群聊</button>
            </template>
            <div class="team-action-card__note">
              <span>契约提醒</span>
              <p>出发前 24 小时内退出或无故缺席，将影响信用分。请确认时间后再加入。</p>
            </div>
          </div>
          <div class="leader-card paper-card">
            <span class="eyebrow">Your host</span>
          <div class="leader-card__profile" @click="goUser(team.leaderId)">
              <SmartImage :src="team.leaderAvatar" :alt="team.leaderName" :seed="team.leaderName" type="avatar" class="leader-card__avatar" />
              <div><strong>{{ team.leaderName }}</strong><span>“{{ team.routeTitle }}，一起慢慢走。”</span></div>
            </div>
            <div class="leader-card__credit"><span>信用分</span><strong>{{ team.leaderCredit }}</strong><small>优秀</small></div>
          </div>
        </aside>
      </div>
    </template>

    <el-dialog v-model="joinOpen" title="申请加入队伍" width="430px">
      <p class="dialog-intro">让队长多认识你一点。简单说说为什么想加入吧。</p>
      <el-input v-model="joinMessage" type="textarea" :rows="4" maxlength="120" show-word-limit placeholder="例如：喜欢拍照，可以帮大家拍合照。" />
      <template #footer>
        <button class="btn btn--ghost btn--sm" @click="joinOpen = false">取消</button>
        <button class="btn btn--accent btn--sm" :disabled="submitting" @click="submitJoin">{{ submitting ? '发送中…' : '发送申请' }}</button>
      </template>
    </el-dialog>

    <el-dialog v-model="reviewOpen" title="给队友写一句" width="430px">
      <div v-if="reviewTarget" class="review-dialog">
        <div class="review-dialog__target">
          <SmartImage :src="reviewTarget.avatar" :alt="reviewTarget.nickname" :seed="reviewTarget.nickname" type="avatar" class="review-dialog__avatar" />
          <span>评价 <strong>{{ reviewTarget.nickname }}</strong></span>
        </div>
        <el-rate v-model="reviewForm.rating" size="large" />
        <el-input v-model="reviewForm.content" type="textarea" :rows="4" maxlength="200" show-word-limit placeholder="这次同行，有什么想对 TA 说的？" />
      </div>
      <template #footer>
        <button class="btn btn--ghost btn--sm" @click="reviewOpen = false">取消</button>
        <button class="btn btn--accent btn--sm" :disabled="submitting" @click="submitReview">提交评价</button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.team-detail-page {
  min-height: 100vh;
}

.team-error {
  width: min(var(--content), calc(100% - 64px));
  margin: 40px auto 100px;
}

.team-hero {
  position: relative;
  height: 440px;
  overflow: hidden;
  background: var(--forest-deep);
  color: var(--ivory);
}

.team-hero__bg {
  position: absolute;
  inset: 0;
}

.team-hero__bg :deep(.smart-image),
.team-hero__bg :deep(img) {
  height: 100%;
}

.team-hero__shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(9, 31, 23, 0.2), rgba(9, 31, 23, 0.86)), linear-gradient(90deg, rgba(9, 31, 23, 0.38), transparent);
}

.team-hero__inner {
  position: relative;
  z-index: 1;
  display: flex;
  width: min(var(--content), calc(100% - 64px));
  height: 100%;
  flex-direction: column;
  margin: 0 auto;
  padding: 29px 0 39px;
}

.team-hero__back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  align-self: flex-start;
  padding: 0;
  border: 0;
  background: transparent;
  color: rgba(247, 243, 232, 0.58);
  font-size: 10px;
  cursor: pointer;
}

.team-hero__back:hover {
  color: var(--ivory);
}

.team-hero__back svg {
  width: 13px;
}

.team-hero__content {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 30px;
  margin-top: auto;
}

.team-hero__copy {
  max-width: 760px;
}

.team-hero__badges {
  display: flex;
  align-items: center;
  gap: 8px;
}

.team-status {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(247, 243, 232, 0.9);
  color: var(--forest);
  font-size: 9px;
  font-weight: 650;
}

.team-status i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}

.team-status.is-ongoing {
  color: var(--terracotta);
}

.team-status.is-finished,
.team-status.is-dissolved {
  color: var(--muted);
}

.team-hero__city {
  color: rgba(247, 243, 232, 0.55);
  font-size: 9px;
  letter-spacing: 0.1em;
}

.team-hero h1 {
  margin-top: 12px;
  font-family: var(--font-display);
  font-size: clamp(38px, 4.5vw, 57px);
  font-weight: 500;
  line-height: 1.25;
}

.team-hero__copy > p {
  margin-top: 7px;
  color: rgba(247, 243, 232, 0.58);
  font-size: 13px;
}

.team-hero__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 21px;
  margin-top: 17px;
  color: rgba(247, 243, 232, 0.7);
  font-size: 10px;
}

.team-hero__meta span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.team-hero__meta svg {
  width: 13px;
  color: var(--gold);
}

.team-hero__leader {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 200px;
  padding: 12px 15px;
  border: 1px solid rgba(247, 243, 232, 0.2);
  border-radius: 14px;
  background: rgba(247, 243, 232, 0.1);
  backdrop-filter: blur(10px);
}

.team-hero__avatar {
  width: 43px;
  height: 43px;
  font-size: 16px;
}

.team-hero__leader div {
  display: flex;
  flex-direction: column;
}

.team-hero__leader span {
  color: rgba(247, 243, 232, 0.45);
  font-size: 7px;
}

.team-hero__leader strong {
  color: var(--ivory);
  font-size: 11px;
}

.team-hero__leader small {
  color: var(--gold);
  font-size: 8px;
}

.team-content {
  display: grid;
  width: min(var(--content), calc(100% - 64px));
  grid-template-columns: minmax(0, 1fr) 295px;
  gap: 38px;
  margin: 0 auto;
  padding: 37px 0 100px;
}

.team-tabs {
  display: flex;
  gap: 25px;
  border-bottom: 1px solid var(--line);
}

.team-tabs button {
  position: relative;
  padding: 0 1px 13px;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.team-tabs button.is-active {
  color: var(--forest-deep);
}

.team-tabs button.is-active::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 2px;
  border-radius: 2px;
  content: '';
  background: var(--terracotta);
}

.team-overview > .paper-card,
.team-members,
.team-applications,
.team-reviews {
  margin-top: 22px;
}

.team-story,
.team-flow,
.team-members-preview {
  padding: 27px;
}

.team-story h2,
.team-flow h2,
.team-members-preview h2 {
  margin-top: 5px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 27px;
  font-weight: 600;
}

.team-story > p {
  margin-top: 13px;
  color: var(--ink-soft);
  font-size: 13px;
  line-height: 1.95;
}

.team-story__info {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  margin: 20px 0 17px;
  padding: 15px 0;
  border-top: 1px dashed var(--line);
  border-bottom: 1px dashed var(--line);
}

.team-story__info div {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.team-story__info span {
  color: var(--muted);
  font-size: 8px;
}

.team-story__info strong {
  color: var(--forest);
  font-size: 11px;
}

.team-story__info small {
  overflow: hidden;
  color: var(--line-dark);
  font-size: 8px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.team-flow {
  margin-top: 16px;
}

.flow-steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
  margin-top: 23px;
}

.flow-step {
  position: relative;
  display: flex;
  gap: 9px;
  padding-right: 15px;
  color: var(--muted);
}

.flow-step::after {
  position: absolute;
  top: 12px;
  right: 0;
  left: 42px;
  height: 1px;
  content: '';
  background: var(--line);
}

.flow-step:last-child::after {
  display: none;
}

.flow-step > span {
  display: grid;
  width: 30px;
  height: 30px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: var(--paper);
  color: var(--muted);
  font-family: var(--font-display);
  font-size: 10px;
}

.flow-step.is-active > span {
  border-color: var(--forest);
  background: var(--forest);
  color: var(--paper);
}

.flow-step > div {
  display: flex;
  flex-direction: column;
}

.flow-step strong {
  color: var(--ink);
  font-size: 10px;
}

.flow-step small {
  margin-top: 2px;
  color: var(--muted);
  font-size: 8px;
}

.team-members-preview {
  margin-top: 16px;
}

.team-members-preview__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.team-members-preview__head button {
  border: 0;
  background: transparent;
  cursor: pointer;
}

.member-row {
  display: flex;
  flex-wrap: wrap;
  gap: 11px;
  margin-top: 20px;
}

.member-mini {
  display: flex;
  width: 93px;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 12px 7px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--ivory);
}

.member-mini__avatar {
  width: 37px;
  height: 37px;
  font-size: 14px;
}

.member-mini strong {
  overflow: hidden;
  max-width: 100%;
  color: var(--ink);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.member-mini > span {
  color: var(--muted);
  font-size: 7px;
}

.member-mini--empty {
  border-style: dashed;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.member-mini--empty > span {
  display: grid;
  width: 35px;
  height: 35px;
  place-items: center;
  border: 1px dashed var(--line-dark);
  border-radius: 50%;
  color: var(--terracotta);
  font-size: 18px;
  font-weight: 300;
}

.member-mini--empty strong {
  color: var(--muted);
}

.members-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 13px;
}

.member-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
}

.member-card__avatar {
  width: 45px;
  height: 45px;
  font-size: 16px;
}

.member-card__info {
  min-width: 0;
  flex: 1;
}

.member-card__info > div {
  display: flex;
  align-items: center;
  gap: 6px;
}

.member-card__info strong {
  color: var(--ink);
  font-size: 11px;
}

.member-card__info div span {
  padding: 1px 5px;
  border-radius: 99px;
  background: var(--forest-soft);
  color: var(--forest);
  font-size: 7px;
}

.member-card__info small {
  color: var(--muted);
  font-size: 8px;
}

.member-card__review {
  padding: 0 10px;
}

.member-card__review svg {
  width: 12px;
}

.join-float {
  margin-top: 20px;
}

.application-card {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  padding: 18px;
  margin-bottom: 11px;
}

.application-card__avatar {
  width: 43px;
  height: 43px;
  font-size: 15px;
}

.application-card__body {
  min-width: 0;
  flex: 1;
}

.application-card__body > div {
  display: flex;
  align-items: center;
  gap: 7px;
}

.application-card__body strong {
  font-size: 12px;
}

.application-card__body div span {
  color: var(--gold);
  font-size: 8px;
}

.application-card__body p {
  margin-top: 4px;
  color: var(--muted);
  font-size: 10px;
  line-height: 1.7;
}

.application-card__body small {
  color: var(--line-dark);
  font-size: 8px;
}

.application-card__actions {
  display: flex;
  flex: 0 0 auto;
  gap: 7px;
}

.app-action {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 6px 9px;
  border-radius: 8px;
  font-size: 9px;
  cursor: pointer;
}

.app-action svg {
  width: 11px;
}

.app-action--approve {
  border: 1px solid var(--forest);
  background: var(--forest);
  color: white;
}

.app-action--reject {
  border: 1px solid var(--line-dark);
  background: transparent;
  color: var(--muted);
}

.review-card {
  padding: 19px;
  margin-bottom: 11px;
}

.review-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.review-card__head div:first-child {
  display: flex;
  flex-direction: column;
}

.review-card__head strong {
  color: var(--ink);
  font-size: 11px;
}

.review-card__head span {
  color: var(--muted);
  font-size: 8px;
}

.review-stars {
  display: flex;
  gap: 1px;
}

.review-stars svg {
  width: 12px;
  color: var(--line-dark);
}

.review-stars svg.is-filled {
  color: var(--gold);
  fill: var(--gold);
}

.review-card p {
  margin-top: 9px;
  color: var(--ink-soft);
  font-size: 11px;
  line-height: 1.8;
}

.review-card > small {
  display: block;
  margin-top: 8px;
  color: var(--line-dark);
  font-size: 8px;
}

.team-aside {
  min-width: 0;
}

.team-action-card {
  position: sticky;
  top: 98px;
  padding: 22px;
}

.team-action-card__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.team-count strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 35px;
  font-weight: 500;
}

.team-count span {
  color: var(--muted);
  font-size: 12px;
}

.team-action-card__remain {
  color: var(--muted);
  font-size: 9px;
}

.team-progress {
  height: 4px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: var(--line);
}

.team-progress span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--forest), var(--terracotta));
}

.team-action-card__status {
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 12px 0 19px;
  color: var(--muted);
  font-size: 9px;
}

.team-action-card__status i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--terracotta);
}

.team-action-card > .btn {
  margin-top: 8px;
}

.team-action-card > .btn svg {
  width: 14px;
}

.team-action-card__note {
  margin-top: 17px;
  padding-top: 13px;
  border-top: 1px dashed var(--line);
}

.team-action-card__note span {
  color: var(--terracotta);
  font-size: 8px;
  font-weight: 650;
}

.team-action-card__note p {
  margin-top: 4px;
  color: var(--muted);
  font-size: 8px;
  line-height: 1.7;
}

.leader-card {
  margin-top: 15px;
  padding: 20px;
}

.leader-card__profile {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 10px;
}

.leader-card__avatar {
  width: 40px;
  height: 40px;
  font-size: 15px;
}

.leader-card__profile div {
  display: flex;
  flex-direction: column;
}

.leader-card__profile strong {
  color: var(--ink);
  font-size: 11px;
}

.leader-card__profile span {
  color: var(--muted);
  font-size: 8px;
  line-height: 1.6;
}

.leader-card__credit {
  display: flex;
  align-items: baseline;
  gap: 5px;
  margin-top: 13px;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
}

.leader-card__credit span {
  color: var(--muted);
  font-size: 8px;
}

.leader-card__credit strong {
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 22px;
}

.leader-card__credit small {
  color: var(--success);
  font-size: 8px;
}

.empty-block {
  border-radius: var(--radius-md);
  background: var(--paper);
}

.dialog-intro {
  margin-bottom: 14px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.7;
}

.review-dialog__target {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 15px;
  color: var(--ink-soft);
  font-size: 11px;
}

.review-dialog__avatar {
  width: 31px;
  height: 31px;
  font-size: 12px;
}

.review-dialog :deep(.el-rate) {
  margin-bottom: 15px;
}

@media (max-width: 960px) {
  .team-content {
    grid-template-columns: 1fr 260px;
    gap: 24px;
  }
  .members-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .team-hero {
    height: 405px;
  }
  .team-hero__inner,
  .team-content,
  .team-error {
    width: calc(100% - 32px);
  }
  .team-hero__inner {
    padding: 20px 0 28px;
  }
  .team-hero__content {
    display: block;
  }
  .team-hero h1 {
    font-size: 36px;
  }
  .team-hero__copy > p {
    font-size: 11px;
  }
  .team-hero__meta {
    gap: 12px;
    font-size: 9px;
  }
  .team-hero__leader {
    display: none;
  }
  .team-content {
    display: block;
    padding: 22px 0 calc(var(--mobile-tab-height) + 45px);
  }
  .team-aside {
    margin-top: 20px;
  }
  .team-action-card {
    position: static;
  }
  .leader-card {
    display: none;
  }
  .team-tabs {
    gap: 17px;
    overflow-x: auto;
    white-space: nowrap;
  }
  .team-tabs button {
    font-size: 11px;
  }
  .team-story,
  .team-flow,
  .team-members-preview {
    padding: 20px;
  }
  .team-story h2,
  .team-flow h2,
  .team-members-preview h2 {
    font-size: 23px;
  }
  .team-story__info {
    grid-template-columns: 1fr;
    gap: 9px;
  }
  .flow-step {
    display: block;
  }
  .flow-step > div {
    margin-top: 7px;
  }
  .flow-step::after {
    display: none;
  }
  .flow-step strong {
    font-size: 9px;
  }
  .flow-step small {
    font-size: 7px;
  }
  .members-grid {
    grid-template-columns: 1fr;
  }
  .application-card {
    flex-wrap: wrap;
  }
  .application-card__actions {
    width: 100%;
    padding-left: 56px;
  }
}
</style>
