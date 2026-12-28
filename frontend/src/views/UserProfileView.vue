<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, CircleClose, Warning } from '@element-plus/icons-vue'
import SmartImage from '@/components/SmartImage.vue'
import PostCard from '@/components/PostCard.vue'
import PageLoader from '@/components/PageLoader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { usersApi } from '@/api/users'
import { communityApi } from '@/api/community'
import { useAuthStore } from '@/stores/auth'
import { formatDate, formatNumber } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const profile = ref(null)
const posts = ref([])
const loading = ref(true)
const error = ref('')
const blocked = ref(false)
const reportOpen = ref(false)
const reportReason = ref('')
const reportDetail = ref('')
const reportReasons = ['色情低俗', '辱骂攻击', '虚假信息', '广告营销', '侵犯隐私', '其他']

const userId = computed(() => route.params.id)
const isSelf = computed(() => Number(auth.currentUser?.id) === Number(userId.value))

async function loadProfile() {
  loading.value = true
  error.value = ''
  try {
    const [data, list] = await Promise.all([
      usersApi.getUserProfile(userId.value),
      communityApi.list({ userId: userId.value, page: 1, size: 20 })
    ])
    profile.value = data
    blocked.value = Boolean(data.blocked)
    posts.value = list.records || list || []
  } catch (err) {
    error.value = err.message || '这位漫步者的主页暂时找不到'
  } finally {
    loading.value = false
  }
}

async function toggleBlock() {
  if (!auth.isLoggedIn) return router.push({ path: '/login', query: { redirect: route.fullPath } })
  try {
    if (blocked.value) {
      await usersApi.unblockUser(userId.value)
      blocked.value = false
      ElMessage.success('已取消拉黑该用户')
    } else {
      await ElMessageBox.confirm('拉黑后，你将不再看到该用户的动态和评论，也无法与其互动。确定拉黑吗？', '拉黑用户', {
        confirmButtonText: '确认拉黑',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await usersApi.blockUser(userId.value)
      blocked.value = true
      ElMessage.success('已拉黑该用户')
    }
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') ElMessage.error(err.message || '操作失败')
  }
}

async function submitReport() {
  if (!reportReason.value) {
    ElMessage.warning('请选择举报原因')
    return
  }
  try {
    await communityApi.report({ targetType: 'USER', targetId: userId.value, reason: reportReason.value, detail: reportDetail.value })
    reportOpen.value = false
    reportReason.value = ''
    reportDetail.value = ''
    ElMessage.success('举报已提交，平台将先进行自动审核')
  } catch (err) {
    ElMessage.error(err.message || '举报提交失败')
  }
}

async function handleLike(post) {
  if (!auth.isLoggedIn) return router.push({ path: '/login', query: { redirect: route.fullPath } })
  const result = await communityApi.like(post.id)
  post.liked = result.liked
  post.likeCount = result.likeCount ?? post.likeCount + (result.liked ? 1 : -1)
}

onMounted(loadProfile)
watch(() => route.params.id, loadProfile)
</script>

<template>
  <div class="user-profile-page">
    <PageLoader v-if="loading" variant="page" text="正在打开这位漫步者的主页…" />
    <div v-else-if="error" class="user-profile-error">
      <EmptyState title="主页暂时找不到" :description="error" action-text="返回" @action="router.back()" />
    </div>

    <template v-else-if="profile">
      <section class="user-hero">
        <div class="user-hero__inner">
          <button class="user-hero__back" @click="router.back()"><ArrowLeft /> 返回</button>
          <div class="user-hero__main">
            <SmartImage :src="profile.avatar" :alt="profile.nickname" :seed="profile.nickname" type="avatar" class="user-hero__avatar" />
            <div class="user-hero__copy">
              <div class="user-hero__name-row">
                <h1>{{ profile.nickname }}</h1>
                <span v-if="profile.verified" class="chip">✓ 已实名</span>
                <span v-if="Number(profile.vipLevel) > 0" class="chip chip--gold">VIP</span>
              </div>
              <p class="user-hero__city">{{ profile.city || '杭州' }} · {{ profile.creditLevel || '良好' }}信用 · 加入于 {{ formatDate(profile.createdAt) }}</p>
              <p class="user-hero__bio">{{ profile.bio || '这位漫步者还没有留下自我介绍。' }}</p>
              <div class="user-hero__tags">
                <span v-for="tag in profile.interests || []" :key="tag" class="chip">{{ tag }}</span>
              </div>
            </div>
            <div class="user-hero__score">
              <strong>{{ profile.creditScore || 100 }}</strong>
              <span>信用分</span>
            </div>
          </div>
          <div class="user-hero__stats">
            <div><strong>{{ formatNumber(profile.stats?.checkins || 0) }}</strong><span>足迹</span></div>
            <div><strong>{{ formatNumber(profile.stats?.posts || 0) }}</strong><span>动态</span></div>
            <div><strong>{{ formatNumber(profile.stats?.likes || 0) }}</strong><span>获赞</span></div>
            <div><strong>{{ formatNumber(profile.stats?.teams || 0) }}</strong><span>组队</span></div>
          </div>
        </div>
      </section>

      <div class="user-profile-content">
        <main class="user-profile-main">
          <div class="user-section-head">
            <div><span class="eyebrow">TA's stories</span><h2>TA 的动态</h2></div>
            <span>{{ posts.length }} 篇</span>
          </div>
          <div v-if="posts.length" class="user-posts">
            <PostCard v-for="post in posts" :key="post.id" :post="post" @like="handleLike" />
          </div>
          <EmptyState v-else title="TA 还没有公开动态" description="等这位漫步者写下第一条城市记录。" />
        </main>

        <aside class="user-profile-aside">
          <div class="user-action-card paper-card">
            <span class="eyebrow">Community care</span>
            <h3>和这位漫步者相处</h3>
            <p>发现不友善的内容，可以举报或拉黑。举报会先经过自动审核。</p>
            <button v-if="!isSelf" class="btn btn--ghost btn--block" @click="toggleBlock"><CircleClose /> {{ blocked ? '取消拉黑' : '拉黑该用户' }}</button>
            <button v-if="!isSelf" class="btn btn--soft btn--block" @click="reportOpen = true"><Warning /> 举报该用户</button>
            <RouterLink v-if="isSelf" class="btn btn--soft btn--block" to="/profile">返回我的主页</RouterLink>
          </div>
        </aside>
      </div>

      <el-dialog v-model="reportOpen" title="举报该用户" width="440px">
        <div class="report-dialog">
          <p class="report-dialog__intro">如果这位用户让社区变得不那么友善，请告诉我们发生了什么。</p>
          <div class="report-reasons">
            <button v-for="reason in reportReasons" :key="reason" :class="{ 'is-active': reportReason === reason }" @click="reportReason = reason">{{ reason }}</button>
          </div>
          <el-input v-model="reportDetail" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="补充说明（可选）" />
        </div>
        <template #footer>
          <button class="btn btn--ghost btn--sm" @click="reportOpen = false">取消</button>
          <button class="btn btn--accent btn--sm" @click="submitReport">提交举报</button>
        </template>
      </el-dialog>
    </template>
  </div>
</template>

<style scoped>
.user-profile-page {
  min-height: 100vh;
  padding-bottom: 90px;
}

.user-profile-error {
  width: min(var(--content), calc(100% - 64px));
  margin: 40px auto 100px;
}

.user-hero {
  background: var(--forest-deep);
  color: var(--ivory);
}

.user-hero__inner {
  width: min(var(--content), calc(100% - 64px));
  margin: 0 auto;
  padding: 22px 0 34px;
}

.user-hero__back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: transparent;
  color: rgba(247, 243, 232, 0.65);
  font-size: 12px;
  cursor: pointer;
}

.user-hero__back:hover { color: var(--ivory); }
.user-hero__back svg { width: 14px; }

.user-hero__main {
  display: flex;
  align-items: center;
  gap: 22px;
  margin-top: 28px;
}

.user-hero__avatar { width: 96px; height: 96px; font-size: 36px; }

.user-hero__copy { min-width: 0; flex: 1; }

.user-hero__name-row { display: flex; align-items: center; gap: 10px; }
.user-hero__name-row h1 { margin: 0; font-family: var(--font-display); font-size: 42px; font-weight: 600; }
.user-hero__city { margin: 6px 0 0; color: rgba(247, 243, 232, 0.62); font-size: 13px; }
.user-hero__bio { margin: 12px 0 0; color: rgba(247, 243, 232, 0.82); font-size: 15px; line-height: 1.7; }
.user-hero__tags { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 13px; }
.user-hero__score { text-align: right; }
.user-hero__score strong { display: block; font-family: var(--font-display); font-size: 46px; color: #e3c387; line-height: 1; }
.user-hero__score span { color: rgba(247, 243, 232, 0.5); font-size: 11px; }

.user-hero__stats { display: flex; gap: 34px; margin-top: 25px; }
.user-hero__stats div { display: flex; flex-direction: column; }
.user-hero__stats strong { font-family: var(--font-display); font-size: 24px; font-weight: 500; }
.user-hero__stats span { color: rgba(247, 243, 232, 0.5); font-size: 11px; }

.user-profile-content {
  display: grid;
  width: min(var(--content), calc(100% - 64px));
  grid-template-columns: minmax(0, 1fr) 270px;
  gap: 26px;
  margin: 26px auto 0;
}

.user-section-head { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 14px; }
.user-section-head h2 { margin: 5px 0 0; font-family: var(--font-display); font-size: 28px; color: var(--forest-deep); }
.user-section-head > span { color: var(--muted); font-size: 12px; }
.user-posts { display: grid; gap: 18px; }

.user-action-card { padding: 20px; }
.user-action-card h3 { margin: 7px 0 8px; font-family: var(--font-display); font-size: 20px; white-space: nowrap; color: var(--forest-deep); }
.user-action-card p { margin: 0 0 14px; color: var(--muted); font-size: 13px; line-height: 1.7; }
.user-action-card .btn { margin-top: 9px; }
.user-action-card .btn svg { width: 16px; height: 16px; flex: 0 0 auto; }

.report-dialog__intro { margin: 0 0 13px; color: var(--muted); font-size: 13px; line-height: 1.7; }
.report-reasons { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 13px; }
.report-reasons button { padding: 6px 12px; border: 1px solid var(--line); border-radius: 999px; background: var(--paper); color: var(--ink-soft); font-size: 12px; cursor: pointer; }
.report-reasons button.is-active { border-color: var(--terracotta); background: var(--terracotta-soft); color: var(--terracotta); }

@media (max-width: 860px) {
  .user-profile-content { grid-template-columns: 1fr; }
  .user-hero__main { align-items: flex-start; flex-wrap: wrap; }
  .user-hero__score { display: none; }
}
</style>
