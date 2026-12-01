<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowRight, Search, Star, Location, Timer, Compass } from '@element-plus/icons-vue'
import SmartImage from '@/components/SmartImage.vue'
import RouteCard from '@/components/RouteCard.vue'
import PostCard from '@/components/PostCard.vue'
import SectionHeader from '@/components/SectionHeader.vue'
import PageLoader from '@/components/PageLoader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { routesApi } from '@/api/routes'
import { communityApi } from '@/api/community'
import { useAuthStore } from '@/stores/auth'
import { formatNumber } from '@/utils/format'

const router = useRouter()
const auth = useAuthStore()

const keyword = ref('')
const loading = ref(true)
const error = ref('')
const recommendations = ref([])
const hotRoutes = ref([])
const latestRoutes = ref([])
const posts = ref([])
const topics = ref([])

const themes = [
  { name: '建筑人文', slug: '历史建筑', icon: '◫', text: '读懂一座城的骨架', tone: 'green', symbol: 'ARCHITECTURE' },
  { name: '湖畔水岸', slug: '湖景', icon: '≈', text: '沿水走，风会慢下来', tone: 'blue', symbol: 'WATERSIDE' },
  { name: '城市摄影', slug: '摄影', icon: '◎', text: '把光线收进口袋', tone: 'orange', symbol: 'PHOTOGRAPHY' },
  { name: '在地美食', slug: '探店美食', icon: '◒', text: '用味觉认识街区', tone: 'gold', symbol: 'LOCAL FOOD' },
  { name: '自然山野', slug: '自然徒步', icon: '❧', text: '出城半小时，进山', tone: 'deep', symbol: 'INTO NATURE' }
]

async function loadHome() {
  loading.value = true
  error.value = ''
  try {
    const [recommendData, hotData, searchData, postData, topicData] = await Promise.all([
      routesApi.getRecommend({ page: 1, size: 4 }),
      routesApi.getHot(6),
      routesApi.search({ page: 1, size: 6 }),
      communityApi.list({ page: 1, size: 3 }),
      communityApi.topics()
    ])
    recommendations.value = recommendData.records || recommendData || []
    hotRoutes.value = hotData.records || hotData || []
    latestRoutes.value = searchData.records || []
    posts.value = postData.records || []
    topics.value = topicData || []
  } catch (err) {
    error.value = err.message || '城市内容暂时走丢了'
  } finally {
    loading.value = false
  }
}

function searchRoutes() {
  router.push({ path: '/routes', query: keyword.value ? { keyword: keyword.value } : {} })
}

function goTheme(slug) {
  router.push({ path: '/routes', query: { tag: slug } })
}

async function handleLike(post) {
  if (!auth.isLoggedIn) {
    router.push({ path: '/login', query: { redirect: '/' } })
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
    router.push({ path: '/login', query: { redirect: '/' } })
    return
  }
  await communityApi.repost(post.id)
  post.repostCount += 1
  ElMessage.success('已转发到你的城市动态')
}

onMounted(loadHome)
</script>

<template>
  <div class="home-view">
    <section class="hero">
      <div class="hero__texture"></div>
      <div class="hero__inner">
        <div class="hero__copy">
          <p class="hero__eyebrow"><span></span>HANGZHOU · SHANGHAI · 2026</p>
          <h1>
            在城市褶皱里，<br />
            <em>走出一条</em>自己的路。
          </h1>
          <p class="hero__desc">
            不赶路，不打卡。跟着本地人的脚步，穿过梧桐树影、旧弄堂与一段刚刚好的风。
            找到今天想走的路，也找到愿意一起走的人。
          </p>
          <div class="hero__search">
            <Search />
            <input
              v-model="keyword"
              type="text"
              placeholder="想走哪里？试试「武康路」或「西湖」"
              aria-label="搜索路线"
              @keydown.enter="searchRoutes"
            />
            <button @click="searchRoutes">寻找路线</button>
          </div>
          <div class="hero__quick">
            <span>今天大家在想</span>
            <button @click="router.push('/routes?tag=摄影')">梧桐树影</button>
            <button @click="router.push('/routes?tag=湖景')">湖边散步</button>
            <button @click="router.push('/routes?distance=3')">3km 以内</button>
          </div>
          <div class="hero__numbers">
            <div><strong>26</strong><span>条城市路线</span></div>
            <div><strong>4.9</strong><span>平均漫游评分</span></div>
            <div><strong>12k</strong><span>位同行者</span></div>
          </div>
        </div>

        <div class="hero__visual">
          <div class="hero__sun"></div>
          <div class="hero__orbital hero__orbital--one"></div>
          <div class="hero__orbital hero__orbital--two"></div>
          <div class="hero__photo hero__photo--main">
            <SmartImage src="/covers/westlake.svg" alt="西湖晨雾中的漫步" seed="hero-main" />
            <div class="hero__photo-label">
              <span>01 / WEST LAKE</span>
              <strong>晨雾漫行</strong>
            </div>
          </div>
          <div class="hero__photo hero__photo--small">
            <SmartImage src="/covers/wukang.svg" alt="武康路梧桐街景" seed="hero-small" />
            <span>梧桐深处</span>
          </div>
          <div class="hero__floating">
            <span class="hero__floating-icon"><Compass /></span>
            <div>
              <small>今日推荐</small>
              <strong>去走一条没走过的路</strong>
            </div>
            <ArrowRight />
          </div>
          <div class="hero__weather">
            <span>杭州 · 微风</span>
            <strong>22°</strong>
            <small>适合散步</small>
          </div>
        </div>
      </div>
      <div class="hero__scroll"><span></span>向下走</div>
    </section>

    <main>
      <section class="home-section discovery">
        <div class="home-section__inner">
          <PageLoader v-if="loading" variant="cards" :count="3" />
          <div v-else-if="error" class="home-error">
            <EmptyState title="今天的路线还在路上" :description="error" action-text="重新寻找" @action="loadHome" />
          </div>
          <template v-else>
            <SectionHeader
              eyebrow="For you"
              title="刚好适合今天的你"
              subtitle="结合你的兴趣、收藏与城市里的实时热度，挑出几段值得出发的路。"
              link-text="查看全部"
              link-to="/routes"
            />
            <div class="recommend-grid">
              <RouteCard
                v-for="(route, index) in recommendations"
                :key="route.id"
                :route="route"
                :rank="index + 1"
                show-reason
                class="reveal-card"
                :style="{ animationDelay: `${index * 80}ms` }"
              />
            </div>

            <div class="home-duo">
              <section class="hot-list paper-card">
                <div class="hot-list__head">
                  <div>
                    <span class="eyebrow">Most loved</span>
                    <h2 class="section-title">这周，大家正在走</h2>
                  </div>
                  <RouterLink to="/routes" class="text-link">完整榜单 →</RouterLink>
                </div>
                <div class="hot-list__items">
                  <RouterLink
                    v-for="(route, index) in hotRoutes.slice(0, 5)"
                    :key="route.id"
                    :to="`/routes/${route.id}`"
                    class="hot-item"
                  >
                    <span class="hot-item__index" :class="{ 'is-top': index < 3 }">{{ String(index + 1).padStart(2, '0') }}</span>
                    <div class="hot-item__image">
                      <SmartImage :src="route.coverUrl" :alt="route.title" :seed="route.id" />
                    </div>
                    <div class="hot-item__info">
                      <strong>{{ route.title }}</strong>
                      <span><Location />{{ route.city }} · {{ route.district }}</span>
                    </div>
                    <div class="hot-item__stats">
                      <span><Star />{{ route.rating }}</span>
                      <small>{{ formatNumber(route.hot) }} 热度</small>
                    </div>
                  </RouterLink>
                </div>
                <div class="hot-list__foot">
                  <span>数据来自浏览、收藏与真实打卡</span>
                  <span class="hot-list__live"><i></i>实时更新</span>
                </div>
              </section>

              <section class="theme-panel">
                <div class="theme-panel__intro">
                  <span class="eyebrow">By feeling</span>
                  <h2 class="section-title">今天想怎么走？</h2>
                  <p>从一种心情出发，路线会自己出现。</p>
                </div>
                <div class="theme-grid">
                  <button
                    v-for="theme in themes"
                    :key="theme.slug"
                    class="theme-card"
                    :class="`theme-card--${theme.tone}`"
                    @click="goTheme(theme.slug)"
                  >
                    <span class="theme-card__symbol">{{ theme.symbol }}</span>
                    <span class="theme-card__icon">{{ theme.icon }}</span>
                    <span class="theme-card__text">
                      <strong>{{ theme.name }}</strong>
                      <small>{{ theme.text }}</small>
                    </span>
                    <span class="theme-card__arrow">↗</span>
                  </button>
                </div>
              </section>
            </div>

            <section class="routes-preview">
              <SectionHeader
                eyebrow="New routes"
                title="新近被点亮的路"
                subtitle="每一条都由本地散步者走过、记录，再分享给你。"
                link-text="去发现更多"
                link-to="/routes"
              />
              <div class="route-grid">
                <RouteCard v-for="route in latestRoutes.slice(0, 3)" :key="route.id" :route="route" />
              </div>
            </section>

            <section class="community-preview">
              <SectionHeader
                eyebrow="City voices"
                title="城市现场"
                subtitle="有人在路上遇见光，也有人把一条巷子写成了故事。"
                link-text="进入社区"
                link-to="/community"
              />
              <div class="community-layout">
                <PostCard
                  v-if="posts[0]"
                  :post="posts[0]"
                  class="community-feature"
                  @like="handleLike"
                  @repost="handleRepost"
                />
                <div class="community-side">
                  <div class="topic-cloud paper-card">
                    <span class="eyebrow">Trending topics</span>
                    <h3>正在发生的城市话题</h3>
                    <RouterLink
                      v-for="topic in topics.slice(0, 4)"
                      :key="topic.name"
                      :to="`/community?topic=${encodeURIComponent(topic.name)}`"
                      class="topic-row"
                    >
                      <span class="topic-row__hash">#</span>
                      <div>
                        <strong>{{ topic.name }}</strong>
                        <small>{{ topic.description }}</small>
                      </div>
                      <span class="topic-row__count">{{ topic.count }}</span>
                    </RouterLink>
                  </div>
                  <div class="mini-post-stack">
                    <PostCard
                      v-for="post in posts.slice(1, 3)"
                      :key="post.id"
                      :post="post"
                      compact
                      @like="handleLike"
                      @repost="handleRepost"
                    />
                  </div>
                </div>
              </div>
            </section>
          </template>
        </div>
      </section>

      <section class="home-cta">
        <div class="home-cta__inner">
          <span class="eyebrow">Walk with someone</span>
          <h2>有些路，一个人走很好；<br /><em>有些路，刚好缺一个你。</em></h2>
          <p>发起一次小组队，选一条路线，把周末交给城市。</p>
          <div class="home-cta__actions">
            <RouterLink to="/teams/create" class="btn btn--accent">发起组队 <ArrowRight /></RouterLink>
            <RouterLink to="/teams" class="btn home-cta__ghost">逛组队大厅</RouterLink>
          </div>
          <div class="home-cta__stamp">XIANG YOU · CITYWALK</div>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.hero {
  position: relative;
  min-height: 670px;
  overflow: hidden;
  background:
    radial-gradient(circle at 78% 16%, rgba(201, 167, 93, 0.18), transparent 28%),
    linear-gradient(135deg, #163a2e 0%, #1f4e3d 55%, #2a5745 100%);
  color: var(--ivory);
}

.hero::before {
  position: absolute;
  top: -20%;
  left: -12%;
  width: 660px;
  height: 660px;
  border: 1px solid rgba(247, 243, 232, 0.08);
  border-radius: 50%;
  content: '';
}

.hero::after {
  position: absolute;
  right: 8%;
  bottom: -240px;
  width: 600px;
  height: 600px;
  border: 1px solid rgba(247, 243, 232, 0.07);
  border-radius: 50%;
  content: '';
}

.hero__texture {
  position: absolute;
  inset: 0;
  opacity: 0.35;
  background-image: url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.08'/%3E%3C/svg%3E");
  pointer-events: none;
}

.hero__inner {
  position: relative;
  z-index: 2;
  display: grid;
  width: min(1260px, calc(100% - 80px));
  min-height: 670px;
  grid-template-columns: minmax(0, 1.03fr) minmax(420px, 0.97fr);
  align-items: center;
  gap: 60px;
  margin: 0 auto;
  padding: 50px 0 74px;
}

.hero__copy {
  max-width: 590px;
}

.hero__eyebrow {
  display: flex;
  align-items: center;
  gap: 10px;
  color: rgba(247, 243, 232, 0.55);
  font-size: 9px;
  font-weight: 650;
  letter-spacing: 0.2em;
}

.hero__eyebrow span {
  width: 28px;
  height: 1px;
  background: var(--terracotta);
}

.hero h1 {
  margin-top: 24px;
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: clamp(46px, 4.4vw, 62px);
  font-weight: 500;
  line-height: 1.28;
  letter-spacing: 0.01em;
}

.hero h1 em {
  color: #e7c78e;
  font-style: normal;
}

.hero__desc {
  max-width: 510px;
  margin-top: 22px;
  color: rgba(247, 243, 232, 0.63);
  font-size: 13px;
  line-height: 2;
}

.hero__search {
  display: flex;
  max-width: 530px;
  height: 58px;
  align-items: center;
  gap: 12px;
  margin-top: 30px;
  padding: 6px 7px 6px 20px;
  border: 1px solid rgba(247, 243, 232, 0.18);
  border-radius: 999px;
  background: rgba(247, 243, 232, 0.1);
  backdrop-filter: blur(12px);
}

.hero__search > svg {
  width: 18px;
  flex: 0 0 auto;
  color: rgba(247, 243, 232, 0.6);
}

.hero__search input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--ivory);
  font-size: 12px;
}

.hero__search input::placeholder {
  color: rgba(247, 243, 232, 0.42);
}

.hero__search button {
  height: 44px;
  flex: 0 0 auto;
  padding: 0 22px;
  border: 0;
  border-radius: 999px;
  background: var(--terracotta);
  color: #fff8f2;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.2s ease, transform 0.2s ease;
}

.hero__search button:hover {
  background: #d95e33;
  transform: translateY(-1px);
}

.hero__quick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 9px;
  margin-top: 15px;
  color: rgba(247, 243, 232, 0.38);
  font-size: 9px;
}

.hero__quick button {
  padding: 0;
  border: 0;
  background: transparent;
  color: rgba(247, 243, 232, 0.58);
  font-size: 9px;
  cursor: pointer;
}

.hero__quick button:hover {
  color: var(--ivory);
}

.hero__quick button::before {
  margin-right: 4px;
  content: '#';
  color: var(--terracotta);
}

.hero__numbers {
  display: flex;
  gap: 38px;
  margin-top: 38px;
  padding-top: 22px;
  border-top: 1px solid rgba(247, 243, 232, 0.11);
}

.hero__numbers div {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.hero__numbers strong {
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 500;
}

.hero__numbers span {
  color: rgba(247, 243, 232, 0.38);
  font-size: 9px;
  letter-spacing: 0.04em;
}

.hero__visual {
  position: relative;
  height: 540px;
}

.hero__sun {
  position: absolute;
  top: 28px;
  right: 30px;
  width: 90px;
  height: 90px;
  border-radius: 50%;
  background: rgba(231, 199, 142, 0.24);
  box-shadow: 0 0 80px rgba(231, 199, 142, 0.24);
}

.hero__orbital {
  position: absolute;
  border: 1px solid rgba(247, 243, 232, 0.12);
  border-radius: 50%;
}

.hero__orbital--one {
  top: 50px;
  right: -40px;
  width: 430px;
  height: 430px;
}

.hero__orbital--two {
  top: 110px;
  right: 10px;
  width: 310px;
  height: 310px;
  border-style: dashed;
}

.hero__photo {
  position: absolute;
  overflow: hidden;
  border: 1px solid rgba(247, 243, 232, 0.18);
  border-radius: 140px 140px 24px 24px;
  box-shadow: 0 30px 80px rgba(9, 28, 21, 0.35);
}

.hero__photo--main {
  top: 50px;
  right: 35px;
  width: 355px;
  height: 440px;
  transform: rotate(2deg);
}

.hero__photo--main :deep(.smart-image),
.hero__photo--main :deep(img) {
  height: 100%;
}

.hero__photo--main::after {
  position: absolute;
  inset: 0;
  content: '';
  background: linear-gradient(180deg, transparent 52%, rgba(10, 31, 23, 0.78));
}

.hero__photo-label {
  position: absolute;
  z-index: 2;
  right: 24px;
  bottom: 25px;
  left: 24px;
  display: flex;
  flex-direction: column;
  color: var(--ivory);
}

.hero__photo-label span {
  color: rgba(247, 243, 232, 0.48);
  font-size: 7px;
  letter-spacing: 0.19em;
}

.hero__photo-label strong {
  margin-top: 3px;
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 500;
}

.hero__photo--small {
  top: 222px;
  left: 0;
  width: 180px;
  height: 220px;
  border-radius: 80px 20px 20px 20px;
  transform: rotate(-5deg);
}

.hero__photo--small :deep(.smart-image),
.hero__photo--small :deep(img) {
  height: 100%;
}

.hero__photo--small::after {
  position: absolute;
  inset: 0;
  content: '';
  background: linear-gradient(180deg, transparent 50%, rgba(10, 31, 23, 0.66));
}

.hero__photo--small span {
  position: absolute;
  z-index: 2;
  bottom: 16px;
  left: 17px;
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 14px;
}

.hero__floating {
  position: absolute;
  right: 0;
  bottom: 12px;
  display: flex;
  width: 295px;
  align-items: center;
  gap: 11px;
  padding: 13px 15px;
  border: 1px solid rgba(247, 243, 232, 0.22);
  border-radius: 16px;
  background: rgba(247, 243, 232, 0.13);
  box-shadow: 0 16px 40px rgba(5, 22, 16, 0.18);
  backdrop-filter: blur(16px);
}

.hero__floating-icon {
  display: grid;
  width: 37px;
  height: 37px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--terracotta);
  color: white;
}

.hero__floating-icon svg {
  width: 17px;
}

.hero__floating div {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.hero__floating small {
  color: rgba(247, 243, 232, 0.5);
  font-size: 8px;
}

.hero__floating strong {
  overflow: hidden;
  color: var(--ivory);
  font-size: 10px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hero__floating > svg {
  width: 13px;
  color: rgba(247, 243, 232, 0.6);
}

.hero__weather {
  position: absolute;
  top: 130px;
  left: 20px;
  display: flex;
  flex-direction: column;
  padding: 12px 15px;
  border: 1px solid rgba(247, 243, 232, 0.16);
  border-radius: 14px;
  background: rgba(18, 50, 41, 0.52);
  color: var(--ivory);
  backdrop-filter: blur(14px);
  animation: float 5s ease-in-out infinite;
}

.hero__weather span {
  color: rgba(247, 243, 232, 0.5);
  font-size: 7px;
  letter-spacing: 0.08em;
}

.hero__weather strong {
  margin: 2px 0;
  font-family: var(--font-display);
  font-size: 27px;
  font-weight: 500;
  line-height: 1;
}

.hero__weather small {
  color: var(--gold);
  font-size: 8px;
}

.hero__scroll {
  position: absolute;
  z-index: 3;
  bottom: 26px;
  left: 50%;
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(247, 243, 232, 0.36);
  font-size: 8px;
  letter-spacing: 0.1em;
  transform: translateX(-50%);
}

.hero__scroll span {
  display: block;
  width: 1px;
  height: 28px;
  background: linear-gradient(180deg, transparent, var(--terracotta));
}

.home-section {
  padding: 76px 0 20px;
}

.home-section__inner {
  width: min(var(--content), calc(100% - 64px));
  margin: 0 auto;
}

.recommend-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
}

.reveal-card {
  animation: fade-in-up 0.6s var(--ease) both;
}

@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
}

.home-duo {
  display: grid;
  grid-template-columns: 1.02fr 0.98fr;
  gap: 24px;
  margin-top: 72px;
}

.hot-list {
  padding: 30px;
}

.hot-list__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
}

.hot-list__head .section-title {
  margin-top: 4px;
  font-size: 29px;
}

.hot-list__items {
  margin-top: 21px;
}

.hot-item {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 11px 0;
  border-bottom: 1px dashed var(--line);
  transition: padding-left 0.25s ease;
}

.hot-item:hover {
  padding-left: 5px;
}

.hot-item__index {
  width: 25px;
  flex: 0 0 auto;
  color: var(--line-dark);
  font-family: var(--font-display);
  font-size: 17px;
  font-style: italic;
}

.hot-item__index.is-top {
  color: var(--terracotta);
}

.hot-item__image {
  width: 64px;
  height: 52px;
  flex: 0 0 auto;
  overflow: hidden;
  border-radius: 8px;
}

.hot-item__image :deep(.smart-image),
.hot-item__image :deep(img) {
  height: 100%;
}

.hot-item__info {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 3px;
}

.hot-item__info strong {
  overflow: hidden;
  color: var(--ink);
  font-size: 12px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hot-item__info span {
  display: flex;
  align-items: center;
  gap: 3px;
  color: var(--muted);
  font-size: 9px;
}

.hot-item__info svg {
  width: 10px;
}

.hot-item__stats {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
}

.hot-item__stats span {
  display: flex;
  align-items: center;
  gap: 2px;
  color: var(--gold);
  font-size: 10px;
  font-weight: 600;
}

.hot-item__stats svg {
  width: 10px;
}

.hot-item__stats small {
  color: var(--muted);
  font-size: 8px;
}

.hot-list__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 17px;
  color: var(--muted);
  font-size: 8px;
}

.hot-list__live {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--forest-3);
}

.hot-list__live i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--terracotta);
  box-shadow: 0 0 0 3px rgba(230, 106, 60, 0.12);
}

.theme-panel {
  padding: 30px;
  border: 1px solid rgba(210, 200, 181, 0.5);
  border-radius: var(--radius-lg);
  background: linear-gradient(140deg, #f2ede1, #e9efe6);
}

.theme-panel__intro .section-title {
  margin-top: 4px;
  font-size: 29px;
}

.theme-panel__intro > p {
  margin-top: 4px;
  color: var(--muted);
  font-size: 11px;
}

.theme-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-top: 22px;
}

.theme-card {
  position: relative;
  display: flex;
  min-height: 94px;
  overflow: hidden;
  align-items: center;
  gap: 11px;
  padding: 15px;
  border: 1px solid rgba(210, 200, 181, 0.4);
  border-radius: 15px;
  background: rgba(255, 253, 247, 0.7);
  text-align: left;
  cursor: pointer;
  transition: transform 0.3s var(--ease), background 0.3s ease;
}

.theme-card:first-child {
  grid-row: span 2;
}

.theme-card:hover {
  background: var(--paper);
  transform: translateY(-3px);
}

.theme-card__symbol {
  position: absolute;
  right: -6px;
  bottom: -15px;
  color: var(--forest);
  font-size: 54px;
  font-weight: 600;
  opacity: 0.06;
  letter-spacing: -0.08em;
}

.theme-card__icon {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 18px;
}

.theme-card--orange .theme-card__icon {
  background: var(--terracotta-soft);
  color: var(--terracotta);
}

.theme-card--gold .theme-card__icon {
  background: var(--gold-soft);
  color: #96732f;
}

.theme-card--blue .theme-card__icon {
  background: #e4ecec;
  color: #466c73;
}

.theme-card--deep .theme-card__icon {
  background: #e6e5dc;
  color: #4d5b4d;
}

.theme-card__text {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 2px;
}

.theme-card__text strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 16px;
  font-weight: 600;
}

.theme-card__text small {
  overflow: hidden;
  color: var(--muted);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.theme-card__arrow {
  margin-left: auto;
  color: var(--muted);
  font-size: 13px;
}

.routes-preview {
  margin-top: 82px;
}

.route-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}

.community-preview {
  margin-top: 82px;
}

.community-layout {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 22px;
  align-items: start;
}

.community-side {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.topic-cloud {
  padding: 23px;
}

.topic-cloud h3 {
  margin: 4px 0 14px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 600;
}

.topic-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 0;
  border-top: 1px dashed var(--line);
}

.topic-row__hash {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 19px;
}

.topic-row div {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.topic-row strong {
  color: var(--ink);
  font-size: 11px;
  font-weight: 650;
}

.topic-row small {
  overflow: hidden;
  color: var(--muted);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.topic-row__count {
  color: var(--muted);
  font-size: 9px;
}

.mini-post-stack {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.mini-post-stack :deep(.post-card) {
  padding: 15px;
}

.mini-post-stack :deep(.post-card__avatar) {
  width: 32px;
  height: 32px;
}

.mini-post-stack :deep(.post-card__images) {
  height: 100px;
}

.mini-post-stack :deep(.post-card__content) {
  font-size: 11px;
}

.mini-post-stack :deep(.post-card__actions) {
  gap: 12px;
}

.home-error {
  min-height: 400px;
}

.home-cta {
  position: relative;
  overflow: hidden;
  margin-top: 94px;
  padding: 86px 0 90px;
  background: var(--ivory-deep);
}

.home-cta::before {
  position: absolute;
  top: 50%;
  left: 8%;
  width: 280px;
  height: 280px;
  border: 1px solid rgba(31, 78, 61, 0.09);
  border-radius: 50%;
  content: '';
  transform: translateY(-50%);
}

.home-cta::after {
  position: absolute;
  top: 50%;
  right: 7%;
  width: 440px;
  height: 440px;
  border: 1px dashed rgba(31, 78, 61, 0.08);
  border-radius: 50%;
  content: '';
  transform: translateY(-50%);
}

.home-cta__inner {
  position: relative;
  z-index: 1;
  width: min(720px, calc(100% - 64px));
  margin: 0 auto;
  text-align: center;
}

.home-cta h2 {
  margin-top: 13px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: clamp(34px, 4vw, 52px);
  font-weight: 500;
  line-height: 1.45;
}

.home-cta h2 em {
  color: var(--terracotta);
  font-style: normal;
}

.home-cta p {
  margin-top: 12px;
  color: var(--muted);
  font-size: 12px;
}

.home-cta__actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 28px;
}

.home-cta__ghost {
  border-color: var(--forest-3);
  background: transparent;
  color: var(--forest);
}

.home-cta__stamp {
  margin-top: 42px;
  color: rgba(31, 78, 61, 0.16);
  font-family: var(--font-display);
  font-size: 10px;
  letter-spacing: 0.4em;
}

@media (max-width: 1200px) {
  .hero__inner {
    width: calc(100% - 48px);
    grid-template-columns: 1fr 0.82fr;
    gap: 25px;
  }
  .hero__photo--main {
    right: 10px;
    width: 310px;
    height: 400px;
  }
  .hero__photo--small {
    width: 150px;
    height: 190px;
    top: 240px;
  }
  .recommend-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 960px) {
  .hero {
    min-height: auto;
  }
  .hero__inner {
    min-height: auto;
    grid-template-columns: 1fr;
    padding: 68px 0 80px;
  }
  .hero__copy {
    max-width: 650px;
  }
  .hero__visual {
    display: none;
  }
  .home-duo {
    grid-template-columns: 1fr;
  }
  .community-layout {
    grid-template-columns: 1fr;
  }
  .route-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .hero__inner {
    width: calc(100% - 36px);
    padding: 48px 0 60px;
  }
  .hero h1 {
    margin-top: 18px;
    font-size: 39px;
    line-height: 1.35;
  }
  .hero__desc {
    margin-top: 15px;
    font-size: 12px;
    line-height: 1.9;
  }
  .hero__search {
    height: 52px;
    margin-top: 24px;
    padding-left: 14px;
  }
  .hero__search button {
    height: 40px;
    padding: 0 16px;
    font-size: 10px;
  }
  .hero__numbers {
    gap: 26px;
    margin-top: 30px;
  }
  .hero__numbers strong {
    font-size: 23px;
  }
  .hero__quick {
    display: none;
  }
  .hero__scroll {
    display: none;
  }
  .home-section {
    padding-top: 52px;
  }
  .home-section__inner {
    width: calc(100% - 32px);
  }
  .recommend-grid,
  .route-grid,
  .mini-post-stack {
    grid-template-columns: 1fr;
  }
  .home-duo,
  .routes-preview,
  .community-preview {
    margin-top: 54px;
  }
  .hot-list,
  .theme-panel {
    padding: 22px;
  }
  .hot-list__head .section-title,
  .theme-panel__intro .section-title {
    font-size: 25px;
  }
  .hot-list__head .text-link {
    display: none;
  }
  .theme-card:first-child {
    grid-row: auto;
  }
  .theme-grid {
    grid-template-columns: 1fr;
  }
  .home-cta {
    margin-top: 64px;
    padding: 64px 0 76px;
  }
  .home-cta__inner {
    width: calc(100% - 36px);
  }
  .home-cta h2 {
    font-size: 31px;
  }
  .home-cta__actions {
    flex-direction: column;
  }
  .home-cta__stamp {
    margin-top: 28px;
  }
}
</style>
