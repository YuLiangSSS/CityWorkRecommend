<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, View, Check, Close, Bottom, RefreshRight } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import SmartImage from '@/components/SmartImage.vue'
import EmptyState from '@/components/EmptyState.vue'
import { adminApi } from '@/api/admin'
import { formatDate, statusText } from '@/utils/format'

const loading = ref(true)
const posts = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const activeStatus = ref('PUBLISHED')
const keyword = ref('')
const viewOpen = ref(false)
const selectedPost = ref(null)

const statusTabs = [
  { value: '', label: '全部' },
  { value: 'PENDING', label: '待人工复核' },
  { value: 'PUBLISHED', label: '已通过' },
  { value: 'REJECTED', label: '已驳回' },
  { value: 'OFFLINE', label: '已下架' }
]

async function loadPosts() {
  loading.value = true
  try {
    const data = await adminApi.getPosts({
      status: activeStatus.value || undefined,
      keyword: keyword.value || undefined,
      page: page.value,
      size: size.value
    })
    posts.value = data.records || []
    total.value = data.total || 0
  } catch (error) {
    ElMessage.error(error.message || '审核列表加载失败')
  } finally {
    loading.value = false
  }
}

function changeStatus(value) {
  activeStatus.value = value
  page.value = 1
  loadPosts()
}

async function approve(post) {
  try {
    await adminApi.auditPost(post.id, 'PUBLISHED', '内容审核通过')
    post.status = 'PUBLISHED'
    ElMessage.success('已通过审核')
    loadPosts()
  } catch (error) {
    ElMessage.error(error.message || '操作失败')
  }
}

async function reject(post) {
  try {
    const { value } = await ElMessageBox.prompt('填写驳回原因，会同步到作者端。', '驳回动态', {
      inputPlaceholder: '例如：疑似广告营销内容',
      confirmButtonText: '确认驳回',
      cancelButtonText: '取消'
    })
    await adminApi.auditPost(post.id, 'REJECTED', value)
    post.status = 'REJECTED'
    ElMessage.success('已驳回')
    loadPosts()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}

async function offline(post) {
  try {
    await ElMessageBox.confirm('下架后该动态将从用户端隐藏，确认执行？', '下架动态', {
      confirmButtonText: '确认下架',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await adminApi.auditPost(post.id, 'OFFLINE', '运营下架')
    post.status = 'OFFLINE'
    ElMessage.success('动态已下架')
    loadPosts()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}

function openView(post) {
  selectedPost.value = post
  viewOpen.value = true
}

onMounted(loadPosts)
</script>

<template>
  <div class="admin-review">
    <AdminPageHeader eyebrow="Content moderation" title="内容审核" description="自动内容审核通过即直接进入「已通过」；管理员只需复核自动审核未判定（疑似/异常）的例外内容。">
      <button class="admin-review-refresh" @click="loadPosts"><RefreshRight /> 刷新队列</button>
    </AdminPageHeader>

    <section class="review-summary">
      <div><span class="review-summary__dot is-wait"></span><div><strong>{{ total }}</strong><small>当前列表工单</small></div></div>
      <div><span class="review-summary__dot is-live"></span><div><strong>自动通过</strong><small>自动内容审核通过 → 直接进已通过</small></div></div>
      <div><span class="review-summary__dot is-done"></span><div><strong>仅例外</strong><small>自动审核未判定才需人工复核</small></div></div>
      <p>审核动作会记录操作人、时间与原因，可在「权限与审计」中追溯。</p>
    </section>

    <section class="review-card">
      <div class="review-toolbar">
        <div class="review-tabs">
          <button v-for="tab in statusTabs" :key="tab.value" :class="{ 'is-active': activeStatus === tab.value }" @click="changeStatus(tab.value)">
            {{ tab.label }}
          </button>
        </div>
        <div class="review-search">
          <Search />
          <input v-model="keyword" placeholder="搜索内容或用户" @keydown.enter="page = 1; loadPosts()" />
        </div>
      </div>

      <el-table v-loading="loading" :data="posts" row-key="id">
        <el-table-column label="动态内容" min-width="310">
          <template #default="{ row }">
            <div class="post-cell">
              <div v-if="row.images?.length" class="post-cell__image">
                <SmartImage :src="row.images[0]" :alt="row.content" :seed="row.id" />
              </div>
              <div v-else class="post-cell__image post-cell__image--empty">无图</div>
              <div class="post-cell__content">
                <p>{{ row.content }}</p>
                <span>#{{ row.topic || '无话题' }} · {{ formatDate(row.createdAt, true) }}</span>
                <span v-if="row.auditReason" class="post-cell__audit">{{ row.auditReason }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="用户" width="110">
          <template #default="{ row }">
            <div class="review-user">
              <SmartImage :src="row.avatar" :alt="row.nickname" :seed="row.nickname" type="avatar" class="review-user__avatar" />
              <span>{{ row.nickname }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="互动" width="120">
          <template #default="{ row }">
            <span class="review-engagement">{{ row.likeCount }} 赞 · {{ row.commentCount }} 评</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="95">
          <template #default="{ row }">
            <span class="audit-status" :class="`is-${row.status.toLowerCase()}`">{{ statusText(row.status, 'audit') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" fixed="right">
          <template #default="{ row }">
            <div class="review-actions">
              <button @click="openView(row)"><View /> 查看</button>
              <button v-if="['PENDING', 'REJECTED'].includes(row.status)" class="is-pass" @click="approve(row)"><Check /> 通过</button>
              <button v-if="row.status === 'PENDING'" class="is-reject" @click="reject(row)"><Close /> 驳回</button>
              <button v-if="row.status === 'PUBLISHED'" class="is-reject" @click="offline(row)"><Bottom /> 下架</button>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <EmptyState title="审核队列已经清空" description="暂时没有需要处理的动态。" compact />
        </template>
      </el-table>

      <div class="review-pagination">
        <el-pagination background layout="prev, pager, next" :total="total" :page-size="size" :current-page="page" @current-change="(value) => { page = value; loadPosts() }" />
      </div>
    </section>

    <el-drawer v-model="viewOpen" title="动态详情" size="480px">
      <div v-if="selectedPost" class="review-drawer">
        <div class="review-drawer__author">
          <SmartImage :src="selectedPost.avatar" :alt="selectedPost.nickname" :seed="selectedPost.nickname" type="avatar" class="review-drawer__avatar" />
          <div><strong>{{ selectedPost.nickname }}</strong><span>{{ formatDate(selectedPost.createdAt, true) }}</span></div>
          <span class="audit-status" :class="`is-${selectedPost.status.toLowerCase()}`">{{ statusText(selectedPost.status, 'audit') }}</span>
        </div>
        <p class="review-drawer__content">{{ selectedPost.content }}</p>
        <div v-if="selectedPost.images?.length" class="review-drawer__images">
          <SmartImage v-for="(image, index) in selectedPost.images" :key="index" :src="image" :alt="`动态图 ${index + 1}`" :seed="`drawer-${selectedPost.id}-${index}`" />
        </div>
        <div class="review-drawer__meta">
          <span>话题 #{{ selectedPost.topic || '无' }}</span>
          <span>点赞 {{ selectedPost.likeCount }} · 评论 {{ selectedPost.commentCount }}</span>
        </div>
        <div class="review-drawer__buttons">
          <button v-if="selectedPost.status !== 'PUBLISHED'" class="admin-btn-primary" @click="approve(selectedPost); viewOpen = false">通过审核</button>
          <button v-if="selectedPost.status === 'PENDING'" class="admin-btn-danger" @click="reject(selectedPost); viewOpen = false">驳回</button>
          <button v-if="selectedPost.status === 'PUBLISHED'" class="admin-btn-danger" @click="offline(selectedPost); viewOpen = false">下架</button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<style scoped>
.admin-review-refresh {
  display: inline-flex;
  height: 41px;
  align-items: center;
  gap: 5px;
  padding: 0 14px;
  border: 1px solid #ddd6c8;
  border-radius: 10px;
  background: #fffdf7;
  color: var(--forest);
  font-size: 15px;
  cursor: pointer;
}

.admin-review-refresh svg {
  width: 14px;
}

.review-summary {
  display: flex;
  align-items: center;
  gap: 34px;
  margin-bottom: 16px;
  padding: 18px 22px;
  border-radius: 14px;
  background: #183d30;
  color: #fffdf7;
}

.review-summary > div {
  display: flex;
  align-items: center;
  gap: 11px;
}

.review-summary__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.review-summary__dot.is-wait {
  background: var(--terracotta);
  box-shadow: 0 0 0 4px rgba(230, 106, 60, 0.16);
}

.review-summary__dot.is-live {
  background: #9bbca8;
}

.review-summary__dot.is-done {
  background: var(--gold);
}

.review-summary > div div {
  display: flex;
  flex-direction: column;
}

.review-summary strong {
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 500;
}

.review-summary small {
  color: rgba(247, 243, 232, 0.7);
  font-size: 14px;
}

.review-summary > p {
  margin-left: auto;
  color: rgba(247, 243, 232, 0.55);
  font-size: 14px;
}

.review-card {
  overflow: hidden;
  border: 1px solid #e2dccf;
  border-radius: 16px;
  background: #fffdf7;
}

.review-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 16px 19px;
  border-bottom: 1px solid #eee8dc;
}

.review-tabs {
  display: flex;
  gap: 5px;
}

.review-tabs button {
  padding: 7px 12px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: #5f6b63;
  font-size: 14px;
  cursor: pointer;
}

.review-tabs button.is-active {
  background: #eef3ef;
  color: var(--forest);
  font-weight: 650;
}

.review-search {
  display: flex;
  width: 228px;
  height: 36px;
  align-items: center;
  gap: 6px;
  padding: 0 11px;
  border: 1px solid #e1dbce;
  border-radius: 8px;
}

.review-search svg {
  width: 13px;
  color: #5f6b63;
}

.review-search input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: 14px;
}

.review-card :deep(.el-table) {
  --el-table-header-bg-color: #faf8f1;
  --el-table-border-color: #eee8dc;
  font-size: 15px;
}

.review-card :deep(.el-table th.el-table__cell) {
  color: #5a685e;
  font-size: 14px;
}

.post-cell {
  display: flex;
  align-items: center;
  gap: 11px;
}

.post-cell__image {
  width: 65px;
  height: 52px;
  flex: 0 0 auto;
  overflow: hidden;
  border-radius: 7px;
}

.post-cell__image :deep(.smart-image),
.post-cell__image :deep(img) {
  height: 100%;
}

.post-cell__image--empty {
  display: grid;
  place-items: center;
  background: #f2eee4;
  color: #b9b1a5;
  font-size: 14px;
}

.post-cell__content {
  min-width: 0;
}

.post-cell__content p {
  display: -webkit-box;
  overflow: hidden;
  color: var(--ink-soft);
  font-size: 15px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.post-cell__content span {
  color: #677168;
  font-size: 14px;
}

.post-cell__content .post-cell__audit {
  display: block;
  margin-top: 2px;
  color: #8f682c;
}

.review-user {
  display: flex;
  align-items: center;
  gap: 6px;
}

.review-user__avatar {
  width: 28px;
  height: 28px;
  font-size: 15px;
}

.review-user span {
  font-size: 14px;
}

.review-engagement {
  color: #5f6b63;
  font-size: 14px;
}

.audit-status {
  padding: 2px 8px;
  border-radius: 119px;
  background: #f2eee4;
  color: #6b7469;
  font-size: 14px;
  white-space: nowrap;
}

.audit-status.is-pending {
  background: #f7eedb;
  color: #a27c36;
}

.audit-status.is-published {
  background: #eaf3ec;
  color: #527a5f;
}

.audit-status.is-rejected,
.audit-status.is-offline {
  background: #f7e4de;
  color: var(--danger);
}

.review-actions {
  display: flex;
  gap: 8px;
}

.review-actions button {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--forest);
  font-size: 14px;
  cursor: pointer;
}

.review-actions button.is-pass {
  color: #4f856a;
}

.review-actions button.is-reject {
  color: var(--terracotta);
}

.review-actions svg {
  width: 12px;
}

.review-pagination {
  display: flex;
  justify-content: flex-end;
  padding: 14px 19px;
  border-top: 1px solid #eee8dc;
}

.review-drawer__author {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-bottom: 18px;
  border-bottom: 1px dashed #e5dfd1;
}

.review-drawer__avatar {
  width: 46px;
  height: 46px;
  font-size: 18px;
}

.review-drawer__author div {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.review-drawer__author strong {
  color: var(--ink);
  font-size: 16px;
}

.review-drawer__author span {
  color: var(--muted);
  font-size: 14px;
}

.review-drawer__content {
  margin-top: 22px;
  color: var(--ink-soft);
  font-size: 16px;
  line-height: 1.9;
  white-space: pre-line;
}

.review-drawer__images {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 7px;
  margin-top: 16px;
}

.review-drawer__images :deep(.smart-image) {
  height: 156px;
  border-radius: 10px;
}

.review-drawer__meta {
  display: flex;
  justify-content: space-between;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px dashed #e5dfd1;
  color: var(--muted);
  font-size: 14px;
}

.review-drawer__buttons {
  display: flex;
  gap: 10px;
  margin-top: 26px;
}

.admin-btn-primary,
.admin-btn-danger {
  height: 41px;
  padding: 0 19px;
  border: 0;
  border-radius: 10px;
  color: white;
  font-size: 15px;
  cursor: pointer;
}

.admin-btn-primary {
  background: var(--forest);
}

.admin-btn-danger {
  background: var(--terracotta);
}

@media (max-width: 768px) {
  .review-summary {
    flex-wrap: wrap;
    gap: 20px;
    padding: 16px;
  }
  .review-summary > p {
    width: 100%;
    margin-left: 0;
  }
  .review-toolbar {
    display: block;
    padding: 13px;
  }
  .review-tabs {
    overflow-x: auto;
  }
  .review-tabs button {
    white-space: nowrap;
  }
  .review-search {
    width: 100%;
    margin-top: 10px;
  }
}
</style>
