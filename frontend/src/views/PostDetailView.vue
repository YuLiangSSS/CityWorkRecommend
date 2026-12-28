<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  ArrowLeft,
  ChatDotRound,
  Close,
  MoreFilled,
  Promotion,
  Star,
  Upload,
  Warning,
  CircleClose
} from '@element-plus/icons-vue'
import SmartImage from '@/components/SmartImage.vue'
import PostCard from '@/components/PostCard.vue'
import PageLoader from '@/components/PageLoader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { communityApi } from '@/api/community'
import { usersApi } from '@/api/users'
import { useAuthStore } from '@/stores/auth'
import { formatDate, formatNumber, relativeTime } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const post = ref(null)
const comments = ref([])
const related = ref([])
const loading = ref(true)
const error = ref('')
const commentText = ref('')
const commentLoading = ref(false)
const repostOpen = ref(false)
const repostComment = ref('')
const reportOpen = ref(false)
const reportTargetType = ref('POST')
const reportReason = ref('')
const reportDetail = ref('')
const actionLoading = ref(false)
const blockedAuthor = ref(false)

const reportReasons = ['广告营销', '不实信息', '言语骚扰', '侵犯隐私', '违法违规', '其他']

const canReport = computed(() => auth.isLoggedIn && Number(post.value?.userId) !== Number(auth.currentUser?.id))

async function loadPost() {
  loading.value = true
  error.value = ''
  try {
    const [postData, commentData, relatedData] = await Promise.all([
      communityApi.detail(route.params.id),
      communityApi.comments(route.params.id, { page: 1, size: 50 }),
      communityApi.list({ page: 1, size: 4 })
    ])
    post.value = postData
    if (auth.isLoggedIn && postData.userId && Number(postData.userId) !== Number(auth.currentUser?.id)) {
      blockedAuthor.value = await usersApi.getBlockStatus(postData.userId).catch(() => false)
    }
    comments.value = commentData.records || commentData || []
    related.value = (relatedData.records || []).filter((item) => Number(item.id) !== Number(post.value.id)).slice(0, 3)
  } catch (err) {
    error.value = err.message || '这条动态暂时看不到'
  } finally {
    loading.value = false
  }
}

function requireLogin() {
  if (auth.isLoggedIn) return true
  router.push({ path: '/login', query: { redirect: route.fullPath } })
  return false
}

function goUser(id) {
  if (id) router.push(`/users/${id}`)
}

async function toggleLike() {
  if (!requireLogin()) return
  actionLoading.value = true
  try {
    const result = await communityApi.like(post.value.id)
    post.value.liked = result.liked
    post.value.likeCount = result.likeCount ?? post.value.likeCount + (result.liked ? 1 : -1)
  } finally {
    actionLoading.value = false
  }
}

async function submitComment() {
  if (!requireLogin()) return
  const content = commentText.value.trim()
  if (!content) {
    ElMessage.warning('写一句想说的话吧')
    return
  }
  commentLoading.value = true
  try {
    const comment = await communityApi.addComment(post.value.id, { content })
    comments.value.push(comment)
    post.value.commentCount = (post.value.commentCount || 0) + 1
    commentText.value = ''
    ElMessage.success('评论已发布')
  } catch (err) {
    ElMessage.error(err.message || '评论失败')
  } finally {
    commentLoading.value = false
  }
}

async function submitRepost() {
  if (!requireLogin()) return
  actionLoading.value = true
  try {
    await communityApi.repost(post.value.id, repostComment.value)
    post.value.repostCount = (post.value.repostCount || 0) + 1
    repostOpen.value = false
    repostComment.value = ''
    ElMessage.success('已转发到你的动态')
  } catch (err) {
    ElMessage.error(err.message || '转发失败')
  } finally {
    actionLoading.value = false
  }
}

async function submitReport() {
  if (!requireLogin()) return
  if (!reportReason.value) {
    ElMessage.warning('请选择举报原因')
    return
  }
  try {
    await communityApi.report({
      targetType: reportTargetType.value,
      targetId: reportTargetType.value === 'USER' ? post.value.userId : post.value.id,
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

function openReport(targetType = 'POST') {
  reportTargetType.value = targetType
  reportReason.value = ''
  reportDetail.value = ''
  reportOpen.value = true
}

async function toggleBlockAuthor() {
  if (!requireLogin()) return
  if (!post.value?.userId) return
  try {
    if (blockedAuthor.value) {
      await usersApi.unblockUser(post.value.userId)
      blockedAuthor.value = false
      ElMessage.success('已取消拉黑该作者')
    } else {
      await ElMessageBox.confirm('拉黑后，你将不再看到该作者的动态和评论，也无法与其互动。确定拉黑吗？', '拉黑作者', {
        confirmButtonText: '确认拉黑',
        cancelButtonText: '取消',
        type: 'warning'
      })
      await usersApi.blockUser(post.value.userId)
      blockedAuthor.value = true
      ElMessage.success('已拉黑该作者')
    }
  } catch (err) {
    if (err !== 'cancel' && err !== 'close') ElMessage.error(err.message || '操作失败')
  }
}

async function handleRelatedLike(item) {
  if (!requireLogin()) return
  const result = await communityApi.like(item.id)
  item.liked = result.liked
  item.likeCount = result.likeCount ?? item.likeCount + (result.liked ? 1 : -1)
}

onMounted(loadPost)
</script>

<template>
  <div class="post-detail-page">
    <PageLoader v-if="loading" variant="page" text="正在寻找这条城市记录…" />
    <div v-else-if="error" class="post-error">
      <EmptyState title="故事暂时找不到" :description="error" action-text="回到城市现场" @action="router.push('/community')" />
    </div>

    <template v-else-if="post">
      <div class="post-detail-top">
        <button class="text-link" @click="router.push('/community')"><ArrowLeft /> 城市现场</button>
        <span>{{ relativeTime(post.createdAt) }} 发布</span>
      </div>

      <div class="post-detail-layout">
        <main class="post-detail-main">
          <article class="post-article paper-card">
            <header class="post-article__head">
              <SmartImage :src="post.avatar" :alt="post.nickname" :seed="post.nickname" type="avatar" class="post-article__avatar" @click="goUser(post.userId)" />
              <div class="post-article__user" @click="goUser(post.userId)">
                <div><strong>{{ post.nickname }}</strong><span>{{ post.level || 'Lv.3' }}</span></div>
                <small>{{ formatDate(post.createdAt, true) }} · 来自城市现场</small>
              </div>
              <el-dropdown v-if="canReport" trigger="click">
                <button class="post-article__more"><MoreFilled /></button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item @click="openReport('POST')"><Warning /> 举报这篇动态</el-dropdown-item>
                    <el-dropdown-item @click="openReport('USER')"><Warning /> 举报作者</el-dropdown-item>
                    <el-dropdown-item divided @click="toggleBlockAuthor"><CircleClose /> {{ blockedAuthor ? '取消拉黑作者' : '拉黑作者' }}</el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </header>

            <div class="post-article__content">
              <p>{{ post.content }}</p>
              <div v-if="post.images?.length" class="post-article__images" :class="`is-${Math.min(post.images.length, 3)}`">
                <SmartImage
                  v-for="(image, index) in post.images"
                  :key="index"
                  :src="image"
                  :alt="`动态图片 ${index + 1}`"
                  :seed="`detail-${post.id}-${index}`"
                />
              </div>
            </div>

            <RouterLink v-if="post.routeTitle" :to="`/routes/${post.routeId}`" class="post-article__route">
              <span class="post-article__route-mark">≈</span>
              <div><small>这条动态关联了路线</small><strong>{{ post.routeTitle }}</strong></div>
              <span>去看看 →</span>
            </RouterLink>

            <div v-if="post.topic" class="post-article__topic">#{{ post.topic }}</div>

            <footer class="post-article__actions">
              <button :class="{ 'is-liked': post.liked }" :disabled="actionLoading" @click="toggleLike">
                <Star /><span>{{ formatNumber(post.likeCount) }}</span>
              </button>
              <a href="#comments"><ChatDotRound /><span>{{ formatNumber(post.commentCount) }}</span></a>
              <button @click="repostOpen = true"><Upload /><span>{{ formatNumber(post.repostCount) }}</span></button>
              <button class="post-article__report" @click="openReport('POST')"><Warning /> 举报</button>
            </footer>
          </article>

          <section id="comments" class="comments-section paper-card">
            <div class="comments-section__head">
              <div><span class="eyebrow">Conversations</span><h2>评论 <small>{{ comments.length }}</small></h2></div>
              <span>友善交流，让城市更柔软</span>
            </div>

            <div class="comment-compose">
              <SmartImage :src="auth.currentUser?.avatar" :alt="auth.currentUser?.nickname || '我'" :seed="auth.currentUser?.nickname" type="avatar" class="comment-compose__avatar" />
              <div class="comment-compose__field">
                <textarea v-model="commentText" rows="2" maxlength="300" placeholder="说点什么…" @keydown.ctrl.enter="submitComment"></textarea>
                <div>
                  <span>{{ commentText.length }}/300</span>
                  <button :disabled="commentLoading" @click="submitComment">{{ commentLoading ? '发布中…' : '发布评论' }}</button>
                </div>
              </div>
            </div>

            <div v-if="comments.length" class="comment-list">
              <article v-for="comment in comments" :key="comment.id" class="comment-item">
                <SmartImage :src="comment.avatar" :alt="comment.nickname" :seed="comment.nickname" type="avatar" class="comment-item__avatar" @click="goUser(comment.userId)" />
                <div class="comment-item__body">
                  <div class="comment-item__meta">
                    <strong @click="goUser(comment.userId)">{{ comment.nickname }}</strong>
                    <span>{{ relativeTime(comment.createdAt) }}</span>
                  </div>
                  <p>{{ comment.content }}</p>
                </div>
              </article>
            </div>
            <div v-else class="comments-empty">
              <ChatDotRound />
              <p>还没有人说话，来坐第一排吧。</p>
            </div>
          </section>
        </main>

        <aside class="post-aside">
          <div class="author-card paper-card">
            <span class="eyebrow">About the author</span>
            <SmartImage :src="post.avatar" :alt="post.nickname" :seed="post.nickname" type="avatar" class="author-card__avatar" />
            <h3 @click="goUser(post.userId)">{{ post.nickname }}</h3>
            <p>在城市里收集一些不值得赶路的瞬间。</p>
            <div class="author-card__stats">
              <span><strong>{{ formatNumber(post.likeCount + 300) }}</strong>获赞</span>
              <span><strong>{{ post.level || 'Lv.3' }}</strong>等级</span>
            </div>
            <button class="btn btn--soft btn--sm btn--block">关注 TA</button>
            <div class="author-card__safety">
              <button @click="openReport('USER')">举报该用户</button>
              <button @click="toggleBlockAuthor">{{ blockedAuthor ? '取消拉黑' : '拉黑该用户' }}</button>
            </div>
          </div>

          <div v-if="related.length" class="related-posts">
            <div class="related-posts__head"><span>继续看看</span><RouterLink to="/community">更多 →</RouterLink></div>
            <PostCard
              v-for="item in related"
              :key="item.id"
              :post="item"
              compact
              @like="handleRelatedLike"
            />
          </div>

          <div class="post-aside__quote">
            <span>“</span>
            <p>城市不是一张地图，<br />是你走过的每一个下午。</p>
          </div>
        </aside>
      </div>
    </template>

    <el-dialog v-model="repostOpen" title="转发这条城市记录" width="430px">
      <el-input v-model="repostComment" type="textarea" :rows="4" maxlength="140" show-word-limit placeholder="说一句转发的话（可选）" />
      <template #footer>
        <button class="btn btn--ghost btn--sm" @click="repostOpen = false">取消</button>
        <button class="btn btn--accent btn--sm" :disabled="actionLoading" @click="submitRepost"><Promotion /> 确认转发</button>
      </template>
    </el-dialog>

    <el-dialog v-model="reportOpen" :title="reportTargetType === 'USER' ? '举报这位用户' : '举报这条动态'" width="440px">
      <div class="report-dialog">
        <p class="report-dialog__intro">如果这条内容让社区变得不那么友善，请告诉我们发生了什么。</p>
        <div class="report-reasons">
          <button
            v-for="reason in reportReasons"
            :key="reason"
            :class="{ 'is-active': reportReason === reason }"
            @click="reportReason = reason"
          >{{ reason }}</button>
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
.post-detail-page {
  min-height: 100vh;
  padding-bottom: 90px;
}

.post-error {
  width: min(var(--content), calc(100% - 64px));
  margin: 40px auto 100px;
}

.post-detail-top {
  display: flex;
  width: min(1100px, calc(100% - 64px));
  align-items: center;
  justify-content: space-between;
  margin: 0 auto;
  padding: 24px 0 20px;
  color: var(--muted);
  font-size: 9px;
}

.post-detail-top .text-link {
  border: 0;
  background: transparent;
  cursor: pointer;
}

.post-detail-layout {
  display: grid;
  width: min(1100px, calc(100% - 64px));
  grid-template-columns: minmax(0, 1fr) 290px;
  gap: 27px;
  margin: 0 auto;
}

.post-article {
  padding: 28px;
}

.post-article__head {
  display: flex;
  align-items: center;
  gap: 11px;
}

.post-article__avatar {
  width: 47px;
  height: 47px;
  font-size: 17px;
}

.post-article__user {
  flex: 1;
}

.post-article__user > div {
  display: flex;
  align-items: center;
  gap: 7px;
}

.post-article__user strong {
  color: var(--ink);
  font-size: 13px;
}

.post-article__user span {
  padding: 1px 6px;
  border-radius: 99px;
  background: var(--gold-soft);
  color: #8e6b2c;
  font-size: 8px;
}

.post-article__user small {
  display: block;
  margin-top: 2px;
  color: var(--muted);
  font-size: 9px;
}

.post-article__more {
  display: grid;
  width: 32px;
  height: 32px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.post-article__more:hover {
  background: var(--ivory);
}

.post-article__more svg {
  width: 17px;
}

.post-article__content {
  margin-top: 22px;
}

.post-article__content > p {
  color: var(--ink-soft);
  font-size: 14px;
  line-height: 2.05;
  white-space: pre-line;
}

.post-article__images {
  display: grid;
  gap: 7px;
  margin-top: 18px;
  overflow: hidden;
  border-radius: 14px;
}

.post-article__images.is-1 {
  max-height: 520px;
  grid-template-columns: 1fr;
}

.post-article__images.is-2 {
  grid-template-columns: repeat(2, 1fr);
}

.post-article__images.is-3 {
  grid-template-columns: 1.7fr 1fr;
  grid-template-rows: repeat(2, 1fr);
}

.post-article__images.is-3 :deep(.smart-image:first-child) {
  grid-row: span 2;
}

.post-article__images :deep(.smart-image) {
  min-height: 180px;
}

.post-article__images.is-2 :deep(.smart-image) {
  height: 290px;
}

.post-article__images.is-3 :deep(.smart-image) {
  height: 210px;
}

.post-article__route {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-top: 22px;
  padding: 13px;
  border-radius: 12px;
  background: var(--ivory);
}

.post-article__route-mark {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--forest);
  color: var(--paper);
  font-family: var(--font-display);
}

.post-article__route div {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.post-article__route small {
  color: var(--muted);
  font-size: 8px;
}

.post-article__route strong {
  overflow: hidden;
  color: var(--forest);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.post-article__route > span:last-child {
  color: var(--terracotta);
  font-size: 9px;
}

.post-article__topic {
  display: inline-block;
  margin-top: 14px;
  padding: 4px 10px;
  border-radius: 99px;
  background: var(--forest-soft);
  color: var(--forest);
  font-size: 9px;
}

.post-article__actions {
  display: flex;
  align-items: center;
  gap: 25px;
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px dashed var(--line);
}

.post-article__actions button,
.post-article__actions a {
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

.post-article__actions button:hover,
.post-article__actions a:hover {
  color: var(--forest);
}

.post-article__actions button.is-liked {
  color: var(--terracotta);
}

.post-article__actions svg {
  width: 16px;
}

.post-article__actions .post-article__report {
  margin-left: auto;
  font-size: 9px;
}

.post-article__actions .post-article__report svg {
  width: 12px;
}

.comments-section {
  margin-top: 17px;
  padding: 27px;
}

.comments-section__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
}

.comments-section__head h2 {
  margin-top: 3px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 600;
}

.comments-section__head h2 small {
  color: var(--terracotta);
  font-family: var(--font-body);
  font-size: 11px;
}

.comments-section__head > span {
  color: var(--muted);
  font-size: 8px;
}

.comment-compose {
  display: flex;
  gap: 10px;
  margin-top: 19px;
  padding-bottom: 20px;
  border-bottom: 1px dashed var(--line);
}

.comment-compose__avatar {
  width: 34px;
  height: 34px;
  font-size: 13px;
}

.comment-compose__field {
  flex: 1;
}

.comment-compose__field textarea {
  width: 100%;
  padding: 9px 12px;
  resize: vertical;
  border: 1px solid var(--line);
  border-radius: 10px;
  outline: none;
  background: var(--ivory);
  color: var(--ink);
  font-size: 11px;
  line-height: 1.7;
}

.comment-compose__field textarea:focus {
  border-color: var(--forest-3);
}

.comment-compose__field > div {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 9px;
  margin-top: 7px;
}

.comment-compose__field span {
  color: var(--line-dark);
  font-size: 8px;
}

.comment-compose__field button {
  padding: 6px 13px;
  border: 0;
  border-radius: 99px;
  background: var(--forest);
  color: var(--paper);
  font-size: 9px;
  cursor: pointer;
}

.comment-list {
  margin-top: 7px;
}

.comment-item {
  display: flex;
  gap: 10px;
  padding: 15px 0;
  border-bottom: 1px dashed var(--line);
}

.comment-item:last-child {
  border-bottom: 0;
}

.comment-item__avatar {
  width: 31px;
  height: 31px;
  font-size: 11px;
}

.comment-item__body {
  flex: 1;
}

.comment-item__meta {
  display: flex;
  align-items: center;
  gap: 7px;
}

.comment-item__meta strong {
  color: var(--ink);
  font-size: 10px;
}

.comment-item__meta span {
  color: var(--line-dark);
  font-size: 8px;
}

.comment-item__body p {
  margin-top: 4px;
  color: var(--ink-soft);
  font-size: 11px;
  line-height: 1.8;
}

.comments-empty {
  display: flex;
  min-height: 130px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: var(--line-dark);
  font-size: 10px;
}

.comments-empty svg {
  width: 23px;
  margin-bottom: 7px;
}

.post-aside {
  min-width: 0;
}

.author-card {
  padding: 23px;
  text-align: center;
}

.author-card .eyebrow {
  display: none;
}

.author-card__avatar {
  width: 62px;
  height: 62px;
  margin: 0 auto;
  font-size: 23px;
}

.author-card h3 {
  margin-top: 10px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 600;
}

.author-card p {
  margin-top: 4px;
  color: var(--muted);
  font-size: 9px;
  line-height: 1.7;
}

.author-card__stats {
  display: flex;
  justify-content: center;
  gap: 23px;
  margin: 16px 0;
  padding: 12px 0;
  border-top: 1px dashed var(--line);
  border-bottom: 1px dashed var(--line);
}

.author-card__stats span {
  display: flex;
  flex-direction: column;
  color: var(--muted);
  font-size: 8px;
}

.author-card__stats strong {
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 500;
}

.author-card__safety {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 12px;
}

.author-card__safety button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 11px;
  cursor: pointer;
}

.author-card__safety button:hover {
  color: var(--terracotta);
}

.related-posts {
  margin-top: 16px;
}

.related-posts__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  color: var(--ink-soft);
  font-size: 10px;
}

.related-posts__head a {
  color: var(--muted);
  font-size: 8px;
}

.related-posts :deep(.post-card) {
  margin-bottom: 9px;
  padding: 14px;
}

.related-posts :deep(.post-card__avatar) {
  width: 29px;
  height: 29px;
}

.related-posts :deep(.post-card__content) {
  margin-top: 9px;
  font-size: 10px;
}

.related-posts :deep(.post-card__images),
.related-posts :deep(.post-card__route),
.related-posts :deep(.post-card__actions) {
  display: none;
}

.post-aside__quote {
  display: flex;
  gap: 7px;
  margin-top: 20px;
  padding: 17px;
  border-left: 1px solid var(--terracotta);
}

.post-aside__quote span {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 30px;
  line-height: 0.8;
}

.post-aside__quote p {
  color: var(--muted);
  font-family: var(--font-display);
  font-size: 11px;
  line-height: 1.8;
}

.report-dialog__intro {
  color: var(--muted);
  font-size: 11px;
  line-height: 1.7;
}

.report-reasons {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin: 15px 0;
}

.report-reasons button {
  padding: 6px 11px;
  border: 1px solid var(--line);
  border-radius: 99px;
  background: var(--paper);
  color: var(--muted);
  font-size: 9px;
  cursor: pointer;
}

.report-reasons button.is-active {
  border-color: var(--terracotta);
  background: var(--terracotta-soft);
  color: var(--terracotta);
}

@media (max-width: 900px) {
  .post-detail-layout {
    grid-template-columns: 1fr 250px;
    gap: 20px;
  }
}

@media (max-width: 768px) {
  .post-detail-page {
    padding-bottom: calc(var(--mobile-tab-height) + 40px);
  }
  .post-detail-top,
  .post-detail-layout,
  .post-error {
    width: calc(100% - 32px);
  }
  .post-detail-top {
    padding: 17px 0 13px;
  }
  .post-detail-layout {
    display: block;
  }
  .post-article {
    padding: 19px;
  }
  .post-article__content > p {
    font-size: 13px;
    line-height: 1.95;
  }
  .post-article__images.is-2 :deep(.smart-image),
  .post-article__images.is-3 :deep(.smart-image) {
    height: 160px;
    min-height: 120px;
  }
  .post-article__actions {
    gap: 17px;
  }
  .post-article__actions .post-article__report {
    display: none;
  }
  .comments-section {
    margin-top: 14px;
    padding: 19px;
  }
  .post-aside {
    display: none;
  }
}

.post-article__avatar,
.post-article__user,
.comment-item__avatar,
.comment-item__meta strong,
.author-card h3 {
  cursor: pointer;
}
</style>
