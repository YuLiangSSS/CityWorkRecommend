<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus, Picture, Close, Promotion, ChatLineSquare, TrendCharts } from '@element-plus/icons-vue'
import SmartImage from '@/components/SmartImage.vue'
import PostCard from '@/components/PostCard.vue'
import PageLoader from '@/components/PageLoader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { communityApi } from '@/api/community'
import { routesApi } from '@/api/routes'
import { uploadApi } from '@/api/upload'
import { useAuthStore } from '@/stores/auth'
import { topics as mockTopics } from '@/data/mock'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const posts = ref([])
const topics = ref([])
const routes = ref([])
const activeTopic = ref(String(route.query.topic || ''))
const loading = ref(true)
const error = ref('')
const page = ref(1)
const total = ref(0)
const pageSize = 10
const composeOpen = ref(false)
const publishing = ref(false)
const uploading = ref(false)
const fileInput = ref(null)
const form = reactive({
  content: '',
  images: [],
  routeId: '',
  topic: ''
})

const filteredTitle = computed(() => activeTopic.value || '全部动态')

async function loadTopics() {
  try {
    topics.value = await communityApi.topics()
  } catch {
    topics.value = mockTopics
  }
}

async function loadPosts(append = false) {
  if (!append) loading.value = true
  error.value = ''
  try {
    const data = await communityApi.list({
      topic: activeTopic.value || undefined,
      page: page.value,
      size: pageSize
    })
    const records = data.records || []
    posts.value = append ? [...posts.value, ...records] : records
    total.value = data.total || records.length
  } catch (err) {
    error.value = err.message || '城市现场暂时没有信号'
  } finally {
    loading.value = false
  }
}

function selectTopic(name) {
  activeTopic.value = activeTopic.value === name ? '' : name
  page.value = 1
  router.replace({ path: '/community', query: activeTopic.value ? { topic: activeTopic.value } : {} })
  loadPosts()
}

function openCompose() {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  form.topic = activeTopic.value || '城市褶皱'
  composeOpen.value = true
}

function chooseImages() {
  fileInput.value?.click()
}

async function handleImageFiles(event) {
  const files = [...(event.target.files || [])].slice(0, 9 - form.images.length)
  if (!files.length) return
  uploading.value = true
  try {
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue
      const url = await uploadApi.upload(file)
      if (url) form.images.push(url)
    }
  } catch (err) {
    ElMessage.error(err.message || '图片上传失败')
  } finally {
    uploading.value = false
    event.target.value = ''
  }
}

function removeImage(index) {
  form.images.splice(index, 1)
}

async function publish() {
  if (form.content.trim().length < 5) {
    ElMessage.warning('再写几个字吧，至少 5 个字')
    return
  }
  publishing.value = true
  try {
    await communityApi.create({
      content: form.content,
      images: form.images,
      routeId: form.routeId || null,
      topic: form.topic
    })
    ElMessage.success('动态已发布，去城市里留个脚印')
    composeOpen.value = false
    form.content = ''
    form.images = []
    form.routeId = ''
    page.value = 1
    await loadPosts()
  } catch (err) {
    ElMessage.error(err.message || '发布失败，请稍后重试')
  } finally {
    publishing.value = false
  }
}

async function handleLike(post) {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  try {
    const result = await communityApi.like(post.id)
    post.liked = result.liked
    post.likeCount = result.likeCount ?? post.likeCount + (result.liked ? 1 : -1)
  } catch (err) {
    ElMessage.error(err.message || '点赞失败')
  }
}

async function handleRepost(post) {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: route.fullPath } })
    return
  }
  await communityApi.repost(post.id)
  post.repostCount += 1
  ElMessage.success('已转发')
}

function loadMore() {
  page.value += 1
  loadPosts(true)
}

onMounted(async () => {
  await Promise.all([loadTopics(), routesApi.search({ page: 1, size: 30 }).then((data) => (routes.value = data.records || []))])
  await loadPosts()
})
</script>

<template>
  <div class="community-page">
    <header class="community-hero">
      <div class="community-hero__inner">
        <div class="community-hero__copy">
          <span class="eyebrow">City voices</span>
          <h1 class="display-title">城市现场，<br /><em>正在发生。</em></h1>
          <p>一条街角的晚风、一段刚走完的路、一次和陌生人的相遇。把城市写下来，故事就有了第二个入口。</p>
          <button class="btn btn--accent" @click="openCompose"><Plus /> 写下此刻</button>
        </div>
        <div class="community-hero__quotes">
          <div class="community-hero__quote quote-one">
            <span>“</span>
            <p>散步是让城市重新变得具体的方式。</p>
          </div>
          <div class="community-hero__quote quote-two">
            <strong>#春日漫游</strong>
            <small>286 个城市瞬间</small>
          </div>
          <div class="community-hero__scribble">see<br />the<br />city.</div>
        </div>
      </div>
    </header>

    <div class="community-content">
      <main class="community-main">
        <div class="topic-tabs">
          <button class="topic-tab" :class="{ 'is-active': !activeTopic }" @click="selectTopic('')">
            <span>全部</span><small>ALL</small>
          </button>
          <button
            v-for="topic in topics"
            :key="topic.name"
            class="topic-tab"
            :class="{ 'is-active': activeTopic === topic.name }"
            @click="selectTopic(topic.name)"
          >
            <span>#{{ topic.name }}</span><small>{{ topic.count }}</small>
          </button>
        </div>

        <div class="feed-head">
          <div>
            <span class="eyebrow">The feed</span>
            <h2>{{ filteredTitle }}</h2>
          </div>
          <button class="feed-compose" @click="openCompose"><Plus /> 发布动态</button>
        </div>

        <PageLoader v-if="loading" :count="3" />
        <div v-else-if="error" class="feed-state">
          <EmptyState title="现场暂时安静" :description="error" action-text="刷新看看" @action="loadPosts" />
        </div>
        <div v-else-if="!posts.length" class="feed-state">
          <EmptyState title="这一页还没有故事" description="成为第一个写下这条话题的人。" action-text="发布动态" @action="openCompose" />
        </div>
        <template v-else>
          <div class="feed-list">
            <PostCard
              v-for="post in posts"
              :key="post.id"
              :post="post"
              @like="handleLike"
              @repost="handleRepost"
            />
          </div>
          <div v-if="posts.length < total" class="load-more">
            <button class="btn btn--ghost btn--sm" @click="loadMore">继续看城市现场</button>
          </div>
          <div v-else class="feed-end"><span>你已经走完了这一页</span><i>✦</i><span>去街上遇见新的故事</span></div>
        </template>
      </main>

      <aside class="community-aside">
        <div class="community-prompt">
          <span class="community-prompt__label">TODAY'S PROMPT</span>
          <h2>今天，<br />你路过了什么？</h2>
          <p>一段树影、一家小店，或是一条以前从未拐进去的巷子。</p>
          <button @click="openCompose">开始写 <span>→</span></button>
        </div>
        <div class="community-topics paper-card">
          <div class="community-topics__head"><span>热门话题</span><TrendCharts /></div>
          <button v-for="(topic, index) in topics.slice(0, 5)" :key="topic.name" class="hot-topic" @click="selectTopic(topic.name)">
            <span class="hot-topic__index">0{{ index + 1 }}</span>
            <div><strong>#{{ topic.name }}</strong><small>{{ topic.description }}</small></div>
            <span class="hot-topic__count">{{ topic.count }}</span>
          </button>
        </div>
        <div class="community-rules">
          <span>巷游社区公约</span>
          <p>分享真实的行走体验，尊重每一位同行者。不发布广告、不泄露他人隐私、不打扰居民生活。</p>
        </div>
      </aside>
    </div>

    <el-dialog v-model="composeOpen" title="写下城市里的此刻" width="580px" class="compose-dialog">
      <div class="compose">
        <div class="compose__user">
          <SmartImage :src="auth.currentUser?.avatar" :alt="auth.currentUser?.nickname || '我'" :seed="auth.currentUser?.nickname" type="avatar" class="compose__avatar" />
          <div><strong>{{ auth.currentUser?.nickname }}</strong><span>在城市现场记录</span></div>
        </div>
        <el-input
          v-model="form.content"
          type="textarea"
          :rows="5"
          maxlength="500"
          show-word-limit
          placeholder="写点什么… 比如刚走过的一条路，或一片刚刚好的光。"
        />
        <div v-if="form.images.length" class="compose__previews">
          <div v-for="(image, index) in form.images" :key="index" class="compose__preview">
            <SmartImage :src="image" :alt="`预览图 ${index + 1}`" :seed="index" />
            <button @click="removeImage(index)"><Close /></button>
          </div>
          <button v-if="form.images.length < 9" class="compose__add" @click="chooseImages"><Plus /></button>
        </div>
        <div class="compose__row">
          <button class="compose__upload" :disabled="uploading" @click="chooseImages">
            <Picture /> {{ uploading ? '上传中…' : '添加图片' }}
          </button>
          <el-select v-model="form.topic" placeholder="选择话题" style="width: 145px">
            <el-option v-for="topic in topics" :key="topic.name" :label="`#${topic.name}`" :value="topic.name" />
          </el-select>
        </div>
        <div class="compose__row">
          <el-select v-model="form.routeId" clearable filterable placeholder="关联一条路线（可选）" style="width: 100%">
            <el-option v-for="item in routes" :key="item.id" :label="item.title" :value="item.id" />
          </el-select>
        </div>
        <input ref="fileInput" type="file" accept="image/*" multiple hidden @change="handleImageFiles" />
        <p class="compose__hint">发布后将经过内容安全审核。请勿发布广告或包含他人隐私的内容。</p>
      </div>
      <template #footer>
        <button class="btn btn--ghost btn--sm" @click="composeOpen = false">取消</button>
        <button class="btn btn--accent btn--sm" :disabled="publishing || uploading" @click="publish">
          <Promotion /> {{ publishing ? '发布中…' : '发布动态' }}
        </button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.community-page {
  min-height: 100vh;
}

.community-hero {
  position: relative;
  overflow: hidden;
  padding: 70px 0 74px;
  background:
    radial-gradient(circle at 83% 35%, rgba(230, 106, 60, 0.1), transparent 24%),
    linear-gradient(140deg, #f0eadb, #f7f3e8);
}

.community-hero::after {
  position: absolute;
  right: -100px;
  bottom: -220px;
  width: 500px;
  height: 500px;
  border: 1px dashed rgba(31, 78, 61, 0.12);
  border-radius: 50%;
  content: '';
}

.community-hero__inner {
  position: relative;
  z-index: 1;
  display: flex;
  width: min(var(--content), calc(100% - 64px));
  align-items: center;
  justify-content: space-between;
  gap: 50px;
  margin: 0 auto;
}

.community-hero__copy {
  max-width: 570px;
}

.community-hero h1 {
  margin-top: 12px;
  color: var(--forest-deep);
  font-size: clamp(42px, 5vw, 63px);
}

.community-hero h1 em {
  color: var(--terracotta);
  font-style: normal;
}

.community-hero__copy > p {
  max-width: 490px;
  margin-top: 15px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.9;
}

.community-hero__copy .btn {
  margin-top: 25px;
}

.community-hero__quotes {
  position: relative;
  width: 340px;
  height: 245px;
  flex: 0 0 auto;
}

.community-hero__quote {
  position: absolute;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: rgba(255, 253, 247, 0.78);
  box-shadow: var(--shadow-2);
  backdrop-filter: blur(8px);
}

.quote-one {
  top: 4px;
  right: 8px;
  width: 265px;
  padding: 24px;
  transform: rotate(3deg);
}

.quote-one span {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 37px;
  line-height: 0.8;
}

.quote-one p {
  margin-top: 8px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 17px;
  line-height: 1.75;
}

.quote-two {
  bottom: 3px;
  left: 0;
  display: flex;
  width: 190px;
  flex-direction: column;
  padding: 15px 18px;
  transform: rotate(-4deg);
}

.quote-two strong {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 17px;
}

.quote-two small {
  color: var(--muted);
  font-size: 9px;
}

.community-hero__scribble {
  position: absolute;
  right: -15px;
  bottom: -7px;
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 38px;
  font-style: italic;
  line-height: 0.8;
  opacity: 0.09;
  transform: rotate(-10deg);
}

.community-content {
  display: grid;
  width: min(1100px, calc(100% - 64px));
  grid-template-columns: minmax(0, 1fr) 285px;
  gap: 38px;
  margin: 0 auto;
  padding: 34px 0 100px;
}

.topic-tabs {
  display: flex;
  gap: 7px;
  overflow-x: auto;
  padding-bottom: 11px;
}

.topic-tab {
  display: flex;
  min-width: max-content;
  align-items: baseline;
  gap: 5px;
  padding: 7px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 10px;
  cursor: pointer;
  transition: all 0.22s ease;
}

.topic-tab small {
  color: var(--line-dark);
  font-size: 7px;
}

.topic-tab.is-active {
  border-color: var(--forest);
  background: var(--forest);
  color: var(--paper);
}

.topic-tab.is-active small {
  color: rgba(247, 243, 232, 0.55);
}

.feed-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin: 25px 2px 19px;
}

.feed-head h2 {
  margin-top: 3px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 30px;
  font-weight: 600;
}

.feed-compose {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 7px 12px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
  color: var(--forest);
  font-size: 10px;
  cursor: pointer;
}

.feed-compose svg {
  width: 13px;
}

.feed-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.feed-state {
  min-height: 350px;
  border-radius: var(--radius-md);
  background: var(--paper);
}

.load-more {
  display: flex;
  justify-content: center;
  padding: 23px 0;
}

.feed-end {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 28px 0;
  color: var(--line-dark);
  font-family: var(--font-display);
  font-size: 11px;
}

.feed-end i {
  color: var(--gold);
  font-size: 9px;
}

.community-aside {
  min-width: 0;
}

.community-prompt {
  padding: 25px;
  border-radius: var(--radius-md);
  background:
    radial-gradient(circle at 100% 0, rgba(201, 167, 93, 0.22), transparent 40%),
    var(--forest);
  color: var(--ivory);
}

.community-prompt__label {
  color: var(--gold);
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 0.19em;
}

.community-prompt h2 {
  margin-top: 9px;
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 500;
  line-height: 1.5;
}

.community-prompt p {
  margin-top: 9px;
  color: rgba(247, 243, 232, 0.52);
  font-size: 9px;
  line-height: 1.8;
}

.community-prompt button {
  margin-top: 18px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--gold);
  font-size: 10px;
  font-weight: 650;
  cursor: pointer;
}

.community-prompt button span {
  margin-left: 4px;
  color: var(--terracotta);
}

.community-topics {
  margin-top: 15px;
  padding: 20px;
}

.community-topics__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--ink-soft);
  font-size: 10px;
  font-weight: 650;
}

.community-topics__head svg {
  width: 13px;
  color: var(--terracotta);
}

.hot-topic {
  display: flex;
  width: 100%;
  align-items: flex-start;
  gap: 8px;
  padding: 11px 0;
  border: 0;
  border-top: 1px dashed var(--line);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.hot-topic:hover strong {
  color: var(--terracotta);
}

.hot-topic__index {
  color: var(--line-dark);
  font-family: var(--font-display);
  font-size: 14px;
  font-style: italic;
}

.hot-topic div {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.hot-topic strong {
  color: var(--ink);
  font-size: 10px;
  transition: color 0.2s ease;
}

.hot-topic small {
  overflow: hidden;
  color: var(--muted);
  font-size: 8px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hot-topic__count {
  color: var(--muted);
  font-size: 8px;
}

.community-rules {
  margin-top: 15px;
  padding: 17px;
  border: 1px dashed var(--line-dark);
  border-radius: 13px;
}

.community-rules span {
  color: var(--terracotta);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.08em;
}

.community-rules p {
  margin-top: 5px;
  color: var(--muted);
  font-size: 8px;
  line-height: 1.8;
}

.compose__user {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 15px;
}

.compose__avatar {
  width: 35px;
  height: 35px;
  font-size: 13px;
}

.compose__user div {
  display: flex;
  flex-direction: column;
}

.compose__user strong {
  color: var(--ink);
  font-size: 11px;
}

.compose__user span {
  color: var(--muted);
  font-size: 8px;
}

.compose__previews {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin-top: 11px;
}

.compose__preview {
  position: relative;
  width: 73px;
  height: 73px;
  overflow: hidden;
  border-radius: 9px;
}

.compose__preview :deep(.smart-image),
.compose__preview :deep(img) {
  height: 100%;
}

.compose__preview button {
  position: absolute;
  top: 3px;
  right: 3px;
  display: grid;
  width: 18px;
  height: 18px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: rgba(15, 30, 23, 0.65);
  color: white;
  cursor: pointer;
}

.compose__preview button svg {
  width: 10px;
}

.compose__add {
  display: grid;
  width: 73px;
  height: 73px;
  place-items: center;
  border: 1px dashed var(--line-dark);
  border-radius: 9px;
  background: var(--ivory);
  color: var(--muted);
  cursor: pointer;
}

.compose__add svg {
  width: 18px;
}

.compose__row {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-top: 12px;
}

.compose__upload {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 11px;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--ivory);
  color: var(--ink-soft);
  font-size: 9px;
  cursor: pointer;
}

.compose__upload svg {
  width: 13px;
  color: var(--forest);
}

.compose__hint {
  margin-top: 12px;
  color: var(--line-dark);
  font-size: 8px;
}

@media (max-width: 960px) {
  .community-hero__quotes {
    width: 290px;
  }
  .quote-one {
    width: 235px;
  }
  .community-content {
    grid-template-columns: minmax(0, 1fr) 255px;
    gap: 25px;
  }
}

@media (max-width: 768px) {
  .community-hero {
    padding: 46px 0 52px;
  }
  .community-hero__inner,
  .community-content {
    width: calc(100% - 32px);
  }
  .community-hero__quotes {
    display: none;
  }
  .community-hero h1 {
    font-size: 40px;
  }
  .community-hero__copy > p {
    font-size: 12px;
  }
  .community-content {
    display: block;
    padding: 20px 0 calc(var(--mobile-tab-height) + 45px);
  }
  .community-aside {
    display: none;
  }
  .topic-tabs {
    margin-right: -16px;
    padding-right: 16px;
  }
  .feed-head h2 {
    font-size: 26px;
  }
  .feed-compose {
    display: none;
  }
}
</style>
