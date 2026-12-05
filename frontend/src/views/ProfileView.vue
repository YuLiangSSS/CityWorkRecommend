<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Bell,
  Collection,
  Edit,
  Guide,
  Location,
  Medal,
  MoreFilled,
  Setting,
  Star,
  Tickets,
  User,
  Warning,
  Check,
  Postcard
} from '@element-plus/icons-vue'
import SmartImage from '@/components/SmartImage.vue'
import RouteCard from '@/components/RouteCard.vue'
import TeamCard from '@/components/TeamCard.vue'
import PostCard from '@/components/PostCard.vue'
import StatCard from '@/components/StatCard.vue'
import PageLoader from '@/components/PageLoader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { useAuthStore } from '@/stores/auth'
import { usersApi } from '@/api/users'
import { routesApi } from '@/api/routes'
import { teamsApi } from '@/api/teams'
import { communityApi } from '@/api/community'
import { couponsApi } from '@/api/coupons'
import { uploadApi } from '@/api/upload'
import { formatDate, formatNumber, relativeTime } from '@/utils/format'

const router = useRouter()
const auth = useAuthStore()

const loading = ref(true)
const activeTab = ref('favorites')
const favorites = ref([])
const myTeams = ref([])
const myPosts = ref([])
const coupons = ref([])
const stats = ref({})
const credit = ref(null)
const membership = ref(null)
const notifications = ref([])
const interests = ref([])
const allInterests = ['建筑人文', '湖畔水岸', '城市摄影', '咖啡小店', '自然山野', '在地美食', '艺术展览', '夜游漫步']

const editOpen = ref(false)
const editForm = reactive({ nickname: '', city: '', bio: '', avatar: '' })
const interestsOpen = ref(false)
const selectedInterests = ref([])
const notificationsOpen = ref(false)
const creditOpen = ref(false)
const verifyOpen = ref(false)
const verifyForm = reactive({ realName: '', idCard: '', phone: '', code: '' })
const submitting = ref(false)
const sendingCode = ref(false)
const avatarInput = ref(null)

const user = computed(() => auth.currentUser || {})
const creditPercent = computed(() => Math.min(100, Math.max(0, Number(credit.value?.score || user.value.creditScore || 0))))
const unreadCount = computed(() => notifications.value.filter((item) => !item.read).length)

const tabs = computed(() => [
  { key: 'favorites', label: '我的收藏', count: favorites.value.length, icon: Collection },
  { key: 'teams', label: '我的队伍', count: myTeams.value.length, icon: Guide },
  { key: 'posts', label: '我的动态', count: myPosts.value.length, icon: Postcard }
])

async function loadProfile() {
  loading.value = true
  try {
    const [favoriteData, teamData, postData, couponData, statsData, creditData, creditLogsData, membershipData, notificationData, interestData] =
      await Promise.all([
        routesApi.getFavorites({ page: 1, size: 12 }),
        teamsApi.list({ page: 1, size: 30 }),
        communityApi.list({ userId: user.value.id, page: 1, size: 12 }),
        couponsApi.my(),
        usersApi.getStats(),
        usersApi.getCredit(),
        usersApi.getCreditLogs(1, 20),
        couponsApi.myMembership(),
        usersApi.getNotifications(),
        usersApi.getInterests()
      ])
    favorites.value = favoriteData.records || favoriteData || []
    const allTeams = teamData.records || []
    myTeams.value = allTeams.filter(
      (team) =>
        Number(team.leaderId) === Number(user.value.id) ||
        team.members?.some((member) => Number(member.userId) === Number(user.value.id))
    )
    myPosts.value = postData.records || []
    coupons.value = (couponData || []).slice(0, 2)
    stats.value = statsData || user.value.stats || {}
    credit.value = { ...creditData, logs: creditLogsData.records || creditLogsData || [] }
    membership.value = membershipData
    notifications.value = notificationData.records || notificationData || []
    interests.value = interestData || user.value.interestTags || []
  } catch (error) {
    ElMessage.error(error.message || '个人主页加载失败')
  } finally {
    loading.value = false
  }
}

function openEdit() {
  const current = user.value
  Object.assign(editForm, {
    nickname: current.nickname || '',
    city: current.city || '',
    bio: current.bio || '',
    avatar: current.avatar || ''
  })
  editOpen.value = true
}

async function saveProfile() {
  if (!editForm.nickname.trim()) {
    ElMessage.warning('昵称不能为空')
    return
  }
  submitting.value = true
  try {
    const data = await usersApi.updateProfile(editForm)
    auth.updateLocalUser({ ...editForm, ...(data || {}) })
    ElMessage.success('资料已更新')
    editOpen.value = false
  } catch (error) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

function chooseAvatar() {
  avatarInput.value?.click()
}

async function handleAvatar(event) {
  const file = event.target.files?.[0]
  if (!file) return
  try {
    const url = await uploadApi.upload(file)
    editForm.avatar = url
    ElMessage.success('头像已上传')
  } catch (error) {
    ElMessage.error(error.message || '头像上传失败')
  } finally {
    event.target.value = ''
  }
}

function openInterests() {
  selectedInterests.value = [...interests.value]
  interestsOpen.value = true
}

function toggleInterest(tag) {
  if (selectedInterests.value.includes(tag)) {
    selectedInterests.value = selectedInterests.value.filter((item) => item !== tag)
  } else if (selectedInterests.value.length < 6) {
    selectedInterests.value.push(tag)
  } else {
    ElMessage.warning('最多选择 6 个兴趣标签')
  }
}

async function saveInterests() {
  submitting.value = true
  try {
    await usersApi.saveInterests(selectedInterests.value)
    interests.value = [...selectedInterests.value]
    auth.updateLocalUser({ interestTags: selectedInterests.value })
    interestsOpen.value = false
    ElMessage.success('兴趣标签已保存，推荐会更懂你')
  } catch (error) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    submitting.value = false
  }
}

async function openNotifications() {
  notificationsOpen.value = true
  const data = await usersApi.getNotifications()
  notifications.value = data.records || data || []
}

async function markAllRead() {
  await usersApi.readAllNotifications()
  notifications.value.forEach((item) => {
    item.read = true
  })
}

async function markRead(item) {
  if (item.read) return
  await usersApi.readNotification(item.id)
  item.read = true
}

async function openVerify() {
  Object.assign(verifyForm, {
    realName: '',
    idCard: '',
    phone: user.value.phone?.replace(/\*/g, '') || '',
    code: ''
  })
  verifyOpen.value = true
}

async function sendVerifyCode() {
  if (!/^1[3-9]\d{9}$/.test(verifyForm.phone)) {
    ElMessage.warning('请输入正确的手机号')
    return
  }
  sendingCode.value = true
  try {
    await usersApi.sendSmsCode(verifyForm.phone)
    ElMessage.success('验证码已发送，5 分钟内有效')
  } catch (error) {
    ElMessage.error(error.message || '验证码发送失败')
  } finally {
    sendingCode.value = false
  }
}

async function submitVerify() {
  if (!verifyForm.realName || !verifyForm.idCard || !verifyForm.phone || !verifyForm.code) {
    ElMessage.warning('请完整填写认证信息')
    return
  }
  submitting.value = true
  try {
    await usersApi.verify(verifyForm)
    auth.updateLocalUser({ realNameStatus: 'VERIFIED', realName: `${verifyForm.realName.slice(0, 1)}*` })
    verifyOpen.value = false
    ElMessage.success('实名认证已完成')
  } catch (error) {
    ElMessage.error(error.message || '认证失败')
  } finally {
    submitting.value = false
  }
}

async function handleDeleteAccount() {
  try {
    await ElMessageBox.confirm(
      '注销后账号将被匿名化，动态与足迹不再展示，信用与优惠券将无法恢复。确定要注销吗？',
      '注销账号',
      { confirmButtonText: '确认注销', cancelButtonText: '我再想想', type: 'warning' }
    )
    await usersApi.deleteAccount()
    await auth.logout()
    ElMessage.success('账号已注销')
    router.push('/')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '注销失败')
  }
}

async function handleLike(post) {
  const result = await communityApi.like(post.id)
  post.liked = result.liked
  post.likeCount = result.likeCount ?? post.likeCount + (result.liked ? 1 : -1)
}

onMounted(loadProfile)
</script>

<template>
  <div class="profile-page">
    <PageLoader v-if="loading" variant="page" text="正在整理你的城市档案…" />
    <template v-else>
      <header class="profile-header">
        <div class="profile-header__bg"></div>
        <div class="profile-header__inner">
          <div class="profile-avatar-wrap">
            <SmartImage :src="user.avatar" :alt="user.nickname" :seed="user.nickname" type="avatar" class="profile-avatar" />
            <span class="profile-avatar__edit" @click="openEdit"><Edit /></span>
          </div>
          <div class="profile-info">
            <div class="profile-info__name">
              <h1>{{ user.nickname }}</h1>
              <span class="profile-level">{{ user.level || 'Lv.6' }}</span>
              <span class="profile-badge" :class="{ 'is-verified': user.realNameStatus === 'VERIFIED' }">
                <Check v-if="user.realNameStatus === 'VERIFIED'" />{{ user.realNameStatus === 'VERIFIED' ? '已实名' : '未实名' }}
              </span>
            </div>
            <p class="profile-bio">{{ user.bio || '在城市褶皱里收集光。' }}</p>
            <div class="profile-meta">
              <span><Location />{{ user.city || '杭州' }}</span>
              <span><Medal />信用 {{ credit?.score || user.creditScore }} · {{ credit?.level || user.creditLevel }}</span>
              <span>加入于 {{ formatDate(user.joinedAt) }}</span>
            </div>
            <div class="profile-tags">
              <span v-for="tag in interests" :key="tag">{{ tag }}</span>
              <button @click="openInterests">+ 编辑兴趣</button>
            </div>
          </div>
          <div class="profile-header__actions">
            <button class="icon-btn" aria-label="站内信" @click="openNotifications">
              <Bell />
              <i v-if="unreadCount" class="profile-header__dot"></i>
            </button>
            <button class="btn btn--ghost btn--sm" @click="openEdit"><Edit /> 编辑资料</button>
          </div>
        </div>
        <div class="profile-header__labels">
          <span>XIANG YOU MEMBER</span>
          <span>NO. {{ String(user.id || 11).padStart(4, '0') }}</span>
        </div>
      </header>

      <div class="profile-content">
        <div class="profile-stats">
          <StatCard label="打卡足迹" :value="stats.footprints || 0" unit="处" icon="pin" tone="green" caption="城市里的坐标" />
          <StatCard label="发布动态" :value="stats.posts || 0" unit="篇" icon="post" tone="orange" caption="记录就是拥有" />
          <StatCard label="收到喜欢" :value="formatNumber(stats.likes || 0)" icon="star" tone="gold" caption="被看见的瞬间" />
          <StatCard label="参与组队" :value="stats.teams || 0" unit="次" icon="team" tone="blue" caption="一起走过的路" />
        </div>

        <div class="profile-layout">
          <main class="profile-main">
            <div class="profile-tabs">
              <button
                v-for="tab in tabs"
                :key="tab.key"
                :class="{ 'is-active': activeTab === tab.key }"
                @click="activeTab = tab.key"
              >
                <component :is="tab.icon" />
                {{ tab.label }}
                <span>{{ tab.count }}</span>
              </button>
            </div>

            <div v-if="activeTab === 'favorites'" class="profile-panel">
              <div v-if="favorites.length" class="profile-routes">
                <RouteCard v-for="route in favorites" :key="route.id" :route="route" />
              </div>
              <EmptyState
                v-else
                title="收藏夹还是空的"
                description="遇到喜欢的路线，点一下收藏就会出现在这里。"
                action-text="去发现路线"
                @action="router.push('/routes')"
              />
            </div>

            <div v-else-if="activeTab === 'teams'" class="profile-panel">
              <div v-if="myTeams.length" class="profile-teams">
                <TeamCard v-for="team in myTeams" :key="team.id" :team="team" />
              </div>
              <EmptyState
                v-else
                title="还没有同行的队伍"
                description="一个人走也很好，但偶尔结伴会有新的故事。"
                action-text="去组队大厅"
                @action="router.push('/teams')"
              />
            </div>

            <div v-else class="profile-panel">
              <div v-if="myPosts.length" class="profile-posts">
                <PostCard v-for="post in myPosts" :key="post.id" :post="post" @like="handleLike" />
              </div>
              <EmptyState
                v-else
                title="还没有写下城市故事"
                description="把今天路上的风，留给下一个经过的人。"
                action-text="发布动态"
                @action="router.push('/community')"
              />
            </div>
          </main>

          <aside class="profile-aside">
            <div class="credit-card">
              <div class="credit-card__head">
                <span class="eyebrow">Credit</span>
                <button @click="creditOpen = true">明细 →</button>
              </div>
              <div class="credit-card__score">
                <div class="credit-ring" :style="{ '--score': `${creditPercent * 3.6}deg` }"><strong>{{ credit?.score || user.creditScore }}</strong></div>
                <div><span>信用分</span><strong>{{ credit?.level || user.creditLevel }}</strong><small>冻结 {{ credit?.frozen || user.frozenScore }} 分</small></div>
              </div>
              <div class="credit-card__bar"><span :style="{ width: `${creditPercent}%` }"></span></div>
              <p>信用是巷游的契约。按时赴约、认真同行，会让每一次相遇更有分量。</p>
            </div>

            <div class="membership-card">
              <div class="membership-card__top">
                <span class="eyebrow">Membership</span>
                <span class="membership-card__badge">{{ membership?.active ? 'VIP' : 'FREE' }}</span>
              </div>
              <h3>{{ membership?.active ? membership.name : '巷游会员' }}</h3>
              <p>{{ membership?.active ? `有效期至 ${membership.expireAt}` : '解锁不限次组队与专属推荐' }}</p>
              <button class="btn btn--accent btn--sm btn--block" @click="router.push('/membership')">
                {{ membership?.active ? '续费会员' : '查看套餐' }}
              </button>
            </div>

            <div class="quick-card paper-card">
              <div class="quick-card__title">我的巷游</div>
              <button @click="router.push('/coupons')"><Tickets /><div><strong>我的券包</strong><span>{{ coupons.length }} 张待使用</span></div><b>→</b></button>
              <button @click="router.push('/footprints')"><Guide /><div><strong>我的足迹</strong><span>{{ stats.footprints || 0 }} 个城市坐标</span></div><b>→</b></button>
              <button @click="openNotifications"><Bell /><div><strong>站内信</strong><span>{{ unreadCount }} 条未读</span></div><b>→</b></button>
              <button @click="router.push('/membership')"><Star /><div><strong>会员中心</strong><span>{{ membership?.active ? '会员权益生效中' : '解锁更多漫步权益' }}</span></div><b>→</b></button>
            </div>

            <div class="security-card paper-card">
              <div class="security-card__title"><Setting /> 账号与安全</div>
              <button @click="openVerify">
                <span>实名认证</span>
                <em :class="{ 'is-done': user.realNameStatus === 'VERIFIED' }">{{ user.realNameStatus === 'VERIFIED' ? '已完成' : '去认证' }} →</em>
              </button>
              <button @click="openEdit">
                <span>个人资料</span><em>编辑 →</em>
              </button>
              <button @click="openNotifications">
                <span>消息通知</span><em>{{ unreadCount }} 条未读 →</em>
              </button>
              <button class="security-card__danger" @click="handleDeleteAccount">
                <span>注销账号</span><em>申请注销 →</em>
              </button>
            </div>

            <button class="profile-logout" @click="auth.logout().then(() => router.push('/'))">退出登录</button>
          </aside>
        </div>
      </div>

      <el-dialog v-model="editOpen" title="编辑个人资料" width="470px">
        <div class="edit-avatar">
          <SmartImage :src="editForm.avatar" :alt="editForm.nickname" :seed="editForm.nickname" type="avatar" class="edit-avatar__image" />
          <button class="btn btn--ghost btn--sm" @click="chooseAvatar">更换头像</button>
          <input ref="avatarInput" type="file" accept="image/*" hidden @change="handleAvatar" />
        </div>
        <div class="edit-form">
          <label class="field-label">昵称</label>
          <el-input v-model="editForm.nickname" maxlength="20" show-word-limit />
          <label class="field-label">所在城市</label>
          <el-select v-model="editForm.city" style="width: 100%">
            <el-option label="杭州" value="杭州" />
            <el-option label="上海" value="上海" />
            <el-option label="苏州" value="苏州" />
          </el-select>
          <label class="field-label">个人简介</label>
          <el-input v-model="editForm.bio" type="textarea" :rows="3" maxlength="100" show-word-limit />
        </div>
        <template #footer>
          <button class="btn btn--ghost btn--sm" @click="editOpen = false">取消</button>
          <button class="btn btn--accent btn--sm" :disabled="submitting" @click="saveProfile">保存修改</button>
        </template>
      </el-dialog>

      <el-dialog v-model="interestsOpen" title="选择你的兴趣" width="470px">
        <p class="dialog-tip">选 3–6 个标签，我们会把更接近你的路线放到首页。</p>
        <div class="interest-grid">
          <button
            v-for="tag in allInterests"
            :key="tag"
            :class="{ 'is-active': selectedInterests.includes(tag) }"
            @click="toggleInterest(tag)"
          >
            {{ tag }} <Check v-if="selectedInterests.includes(tag)" />
          </button>
        </div>
        <template #footer>
          <button class="btn btn--ghost btn--sm" @click="interestsOpen = false">取消</button>
          <button class="btn btn--accent btn--sm" :disabled="submitting" @click="saveInterests">保存兴趣</button>
        </template>
      </el-dialog>

      <el-drawer v-model="notificationsOpen" title="站内信" size="420px">
        <div class="notification-list">
          <div class="notification-head"><span>{{ unreadCount }} 条未读</span><button @click="markAllRead">全部已读</button></div>
          <button v-for="item in notifications" :key="item.id" class="notification-item" :class="{ 'is-unread': !item.read }" @click="markRead(item)">
            <i></i>
            <div><strong>{{ item.title }}</strong><p>{{ item.content }}</p><small>{{ relativeTime(item.createdAt) }}</small></div>
          </button>
          <EmptyState v-if="!notifications.length" title="没有新消息" description="去走一段路，新的故事会来找你。" compact />
        </div>
      </el-drawer>

      <el-dialog v-model="creditOpen" title="信用分明细" width="470px">
        <div class="credit-dialog__summary">
          <strong>{{ credit?.score || user.creditScore }}</strong>
          <span>当前信用分 · {{ credit?.level || user.creditLevel }}</span>
          <small>冻结 {{ credit?.frozen || 0 }} 分</small>
        </div>
        <div class="credit-logs">
          <div v-for="log in credit?.logs || []" :key="log.id" class="credit-log">
            <span :class="{ 'is-plus': log.delta > 0 }">{{ log.delta > 0 ? '+' : '' }}{{ log.delta }}</span>
            <div><strong>{{ log.reason }}</strong><small>{{ formatDate(log.createdAt, true) }}</small></div>
          </div>
        </div>
      </el-dialog>

      <el-dialog v-model="verifyOpen" title="实名认证" width="460px">
        <div class="verify-note"><Warning /> 演示模式：证件信息仅用于本地验证，不会上传真实身份数据。</div>
        <div class="edit-form">
          <label class="field-label">真实姓名</label>
          <el-input v-model="verifyForm.realName" placeholder="请输入姓名" />
          <label class="field-label">身份证号</label>
          <el-input v-model="verifyForm.idCard" maxlength="18" placeholder="请输入身份证号" />
          <label class="field-label">手机号</label>
          <el-input v-model="verifyForm.phone" maxlength="11" placeholder="请输入手机号" />
          <label class="field-label">验证码</label>
          <div class="verify-code"><el-input v-model="verifyForm.code" maxlength="6" placeholder="请输入 6 位验证码" /><button :disabled="sendingCode" @click="sendVerifyCode">{{ sendingCode ? '发送中…' : '获取验证码' }}</button></div>
        </div>
        <template #footer>
          <button class="btn btn--ghost btn--sm" @click="verifyOpen = false">取消</button>
          <button class="btn btn--accent btn--sm" :disabled="submitting" @click="submitVerify">提交认证</button>
        </template>
      </el-dialog>
    </template>
  </div>
</template>

<style scoped>
.profile-page {
  min-height: 100vh;
}

.profile-header {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at 77% 22%, rgba(201, 167, 93, 0.2), transparent 24%),
    var(--forest);
  color: var(--ivory);
}

.profile-header::after {
  position: absolute;
  right: 5%;
  bottom: -250px;
  width: 550px;
  height: 550px;
  border: 1px solid rgba(247, 243, 232, 0.08);
  border-radius: 50%;
  content: '';
}

.profile-header__bg {
  position: absolute;
  inset: 0;
  opacity: 0.25;
  background-image: url("data:image/svg+xml,%3Csvg width='70' height='70' viewBox='0 0 70 70' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.09'/%3E%3C/svg%3E");
}

.profile-header__inner {
  position: relative;
  z-index: 1;
  display: flex;
  width: min(var(--content), calc(100% - 64px));
  align-items: center;
  gap: 24px;
  margin: 0 auto;
  padding: 57px 0 48px;
}

.profile-avatar-wrap {
  position: relative;
  flex: 0 0 auto;
}

.profile-avatar {
  width: 108px;
  height: 108px;
  border: 3px solid rgba(247, 243, 232, 0.38);
  font-size: 38px;
  box-shadow: 0 10px 30px rgba(7, 24, 17, 0.2);
}

.profile-avatar__edit {
  position: absolute;
  right: 0;
  bottom: 0;
  display: grid;
  width: 27px;
  height: 27px;
  place-items: center;
  border: 2px solid var(--forest);
  border-radius: 50%;
  background: var(--terracotta);
  color: white;
  cursor: pointer;
}

.profile-avatar__edit svg {
  width: 12px;
}

.profile-info {
  flex: 1;
}

.profile-info__name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.profile-info__name h1 {
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 38px;
  font-weight: 500;
  line-height: 1.2;
}

.profile-level {
  padding: 3px 8px;
  border: 1px solid rgba(201, 167, 93, 0.5);
  border-radius: 999px;
  color: var(--gold);
  font-size: 8px;
}

.profile-badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(247, 243, 232, 0.12);
  color: rgba(247, 243, 232, 0.52);
  font-size: 8px;
}

.profile-badge.is-verified {
  color: var(--gold);
}

.profile-badge svg {
  width: 10px;
}

.profile-bio {
  max-width: 550px;
  margin-top: 6px;
  color: rgba(247, 243, 232, 0.6);
  font-size: 11px;
  line-height: 1.8;
}

.profile-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  margin-top: 10px;
  color: rgba(247, 243, 232, 0.4);
  font-size: 8px;
}

.profile-meta span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.profile-meta svg {
  width: 11px;
}

.profile-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 13px;
}

.profile-tags span {
  padding: 4px 9px;
  border: 1px solid rgba(247, 243, 232, 0.18);
  border-radius: 999px;
  color: rgba(247, 243, 232, 0.7);
  font-size: 8px;
}

.profile-tags button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--gold);
  font-size: 8px;
  cursor: pointer;
}

.profile-header__actions {
  display: flex;
  align-items: center;
  gap: 9px;
  align-self: flex-start;
  padding-top: 15px;
}

.profile-header__actions .icon-btn {
  position: relative;
  border-color: rgba(247, 243, 232, 0.22);
  background: rgba(247, 243, 232, 0.08);
  color: var(--ivory);
}

.profile-header__actions .icon-btn:hover {
  background: var(--ivory);
  color: var(--forest);
}

.profile-header__dot {
  position: absolute;
  top: 8px;
  right: 9px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--terracotta);
}

.profile-header__actions .btn {
  border-color: rgba(247, 243, 232, 0.25);
  color: var(--ivory);
}

.profile-header__actions .btn:hover {
  background: var(--ivory);
  color: var(--forest);
}

.profile-header__labels {
  position: relative;
  z-index: 1;
  display: flex;
  width: min(var(--content), calc(100% - 64px));
  justify-content: space-between;
  margin: 0 auto;
  padding: 0 0 16px;
  color: rgba(247, 243, 232, 0.18);
  font-size: 7px;
  letter-spacing: 0.25em;
}

.profile-content {
  width: min(var(--content), calc(100% - 64px));
  margin: 0 auto;
  padding: 25px 0 100px;
}

.profile-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.profile-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 28px;
  margin-top: 28px;
}

.profile-main {
  min-width: 0;
}

.profile-tabs {
  display: flex;
  gap: 7px;
  padding: 5px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
  width: fit-content;
}

.profile-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 8px 15px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 10px;
  cursor: pointer;
}

.profile-tabs button.is-active {
  background: var(--forest);
  color: var(--paper);
}

.profile-tabs button svg {
  width: 12px;
}

.profile-tabs button span {
  color: var(--line-dark);
  font-size: 8px;
}

.profile-tabs button.is-active span {
  color: rgba(247, 243, 232, 0.5);
}

.profile-panel {
  margin-top: 20px;
  min-height: 360px;
}

.profile-routes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.profile-teams {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.profile-posts {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.profile-aside {
  min-width: 0;
}

.credit-card {
  padding: 23px;
  border-radius: var(--radius-md);
  background:
    radial-gradient(circle at 100% 0, rgba(201, 167, 93, 0.22), transparent 32%),
    var(--forest-deep);
  color: var(--ivory);
}

.credit-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.credit-card__head .eyebrow {
  color: var(--gold);
}

.credit-card__head button {
  padding: 0;
  border: 0;
  background: transparent;
  color: rgba(247, 243, 232, 0.45);
  font-size: 8px;
  cursor: pointer;
}

.credit-card__score {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-top: 14px;
}

.credit-ring {
  display: grid;
  width: 76px;
  height: 76px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: conic-gradient(var(--gold) var(--score), rgba(247, 243, 232, 0.12) 0);
  position: relative;
}

.credit-ring::before {
  position: absolute;
  width: 62px;
  height: 62px;
  border-radius: 50%;
  content: '';
  background: var(--forest-deep);
}

.credit-ring strong {
  position: relative;
  z-index: 1;
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 500;
}

.credit-card__score > div:last-child {
  display: flex;
  flex-direction: column;
}

.credit-card__score span {
  color: rgba(247, 243, 232, 0.45);
  font-size: 8px;
}

.credit-card__score div:last-child strong {
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 500;
}

.credit-card__score small {
  color: var(--gold);
  font-size: 8px;
}

.credit-card__bar {
  height: 3px;
  margin-top: 14px;
  overflow: hidden;
  border-radius: 99px;
  background: rgba(247, 243, 232, 0.14);
}

.credit-card__bar span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: var(--gold);
}

.credit-card > p {
  margin-top: 10px;
  color: rgba(247, 243, 232, 0.38);
  font-size: 8px;
  line-height: 1.7;
}

.membership-card {
  margin-top: 13px;
  padding: 20px;
  border-radius: var(--radius-md);
  background:
    radial-gradient(circle at 90% 15%, rgba(247, 243, 232, 0.2), transparent 30%),
    var(--terracotta);
  color: #fff8f2;
}

.membership-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.membership-card__top .eyebrow {
  color: rgba(255, 248, 242, 0.6);
}

.membership-card__badge {
  padding: 2px 7px;
  border: 1px solid rgba(255, 248, 242, 0.4);
  border-radius: 99px;
  font-size: 7px;
  letter-spacing: 0.1em;
}

.membership-card h3 {
  margin-top: 10px;
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 500;
}

.membership-card p {
  margin-top: 2px;
  color: rgba(255, 248, 242, 0.6);
  font-size: 8px;
}

.membership-card .btn {
  margin-top: 14px;
  border-color: rgba(255, 248, 242, 0.4);
  background: #fff8f2;
  color: var(--terracotta);
}

.quick-card,
.security-card {
  margin-top: 13px;
  padding: 18px;
}

.quick-card__title,
.security-card__title {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-bottom: 8px;
  color: var(--ink-soft);
  font-size: 10px;
  font-weight: 650;
}

.quick-card__title svg,
.security-card__title svg {
  width: 13px;
  color: var(--terracotta);
}

.quick-card button,
.security-card button {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 8px;
  padding: 9px 0;
  border: 0;
  border-top: 1px dashed var(--line);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.quick-card button > svg {
  width: 14px;
  color: var(--forest-3);
}

.quick-card button div,
.security-card button span {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.quick-card strong {
  color: var(--ink);
  font-size: 9px;
}

.quick-card span {
  color: var(--muted);
  font-size: 7px;
}

.quick-card b {
  color: var(--terracotta);
  font-size: 10px;
}

.security-card button span {
  color: var(--ink-soft);
  font-size: 9px;
}

.security-card button em {
  color: var(--muted);
  font-size: 8px;
  font-style: normal;
}

.security-card button em.is-done {
  color: var(--success);
}

.security-card__danger span,
.security-card__danger em {
  color: var(--danger) !important;
}

.profile-logout {
  width: 100%;
  padding: 12px;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 9px;
  cursor: pointer;
}

.profile-logout:hover {
  color: var(--danger);
}

.edit-avatar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
}

.edit-avatar__image {
  width: 64px;
  height: 64px;
  font-size: 23px;
}

.edit-form :deep(.el-input),
.edit-form :deep(.el-select),
.edit-form :deep(.el-textarea) {
  margin-bottom: 14px;
}

.edit-form .field-label {
  margin-top: 0;
}

.dialog-tip {
  margin-bottom: 15px;
  color: var(--muted);
  font-size: 11px;
}

.interest-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.interest-grid button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 13px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
  color: var(--muted);
  font-size: 10px;
  cursor: pointer;
}

.interest-grid button.is-active {
  border-color: var(--forest);
  background: var(--forest-soft);
  color: var(--forest);
}

.interest-grid svg {
  width: 11px;
}

.notification-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  color: var(--muted);
  font-size: 10px;
}

.notification-head button {
  border: 0;
  background: transparent;
  color: var(--terracotta);
  font-size: 9px;
  cursor: pointer;
}

.notification-list .notification-item {
  display: flex;
  width: 100%;
  align-items: flex-start;
  gap: 8px;
  padding: 13px 0;
  border: 0;
  border-top: 1px dashed var(--line);
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.notification-list .notification-item > i {
  width: 5px;
  height: 5px;
  flex: 0 0 auto;
  margin-top: 7px;
  border-radius: 50%;
  background: var(--line-dark);
}

.notification-list .notification-item.is-unread > i {
  background: var(--terracotta);
}

.notification-list .notification-item div {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.notification-list .notification-item strong {
  color: var(--ink);
  font-size: 10px;
}

.notification-list .notification-item p {
  color: var(--muted);
  font-size: 9px;
  line-height: 1.7;
}

.notification-list .notification-item small {
  color: var(--line-dark);
  font-size: 7px;
}

.credit-dialog__summary {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 15px;
  border-radius: 12px;
  background: var(--ivory);
}

.credit-dialog__summary strong {
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 500;
}

.credit-dialog__summary span {
  color: var(--muted);
  font-size: 9px;
}

.credit-dialog__summary small {
  color: var(--gold);
  font-size: 8px;
}

.credit-logs {
  margin-top: 12px;
}

.credit-log {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 0;
  border-bottom: 1px dashed var(--line);
}

.credit-log > span {
  width: 40px;
  color: var(--danger);
  font-family: var(--font-display);
  font-size: 17px;
  text-align: right;
}

.credit-log > span.is-plus {
  color: var(--success);
}

.credit-log div {
  display: flex;
  flex-direction: column;
}

.credit-log strong {
  color: var(--ink);
  font-size: 9px;
}

.credit-log small {
  color: var(--muted);
  font-size: 7px;
}

.verify-note {
  display: flex;
  gap: 6px;
  margin-bottom: 15px;
  padding: 10px;
  border-radius: 9px;
  background: var(--gold-soft);
  color: #8e6b2c;
  font-size: 8px;
  line-height: 1.6;
}

.verify-note svg {
  width: 13px;
  flex: 0 0 auto;
}

.verify-code {
  display: flex;
  gap: 7px;
}

.verify-code button {
  flex: 0 0 auto;
  padding: 0 12px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--ivory);
  color: var(--forest);
  font-size: 9px;
  cursor: pointer;
}

@media (max-width: 1000px) {
  .profile-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .profile-layout {
    grid-template-columns: minmax(0, 1fr) 270px;
    gap: 20px;
  }
  .profile-routes,
  .profile-teams {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .profile-header__inner,
  .profile-header__labels,
  .profile-content {
    width: calc(100% - 32px);
  }
  .profile-header__inner {
    flex-wrap: wrap;
    gap: 15px;
    padding: 35px 0 29px;
  }
  .profile-avatar {
    width: 76px;
    height: 76px;
    font-size: 28px;
  }
  .profile-info {
    flex: 1;
    min-width: 200px;
  }
  .profile-info__name h1 {
    font-size: 27px;
  }
  .profile-bio {
    font-size: 10px;
  }
  .profile-meta {
    gap: 9px;
  }
  .profile-meta span:last-child {
    display: none;
  }
  .profile-header__actions {
    width: 100%;
    padding-top: 0;
    justify-content: flex-end;
  }
  .profile-header__actions .btn {
    display: none;
  }
  .profile-header__labels {
    padding-bottom: 10px;
  }
  .profile-content {
    padding: 16px 0 calc(var(--mobile-tab-height) + 45px);
  }
  .profile-stats {
    gap: 9px;
  }
  .profile-stats :deep(.stat-card) {
    min-height: 113px;
    padding: 15px;
  }
  .profile-stats :deep(.stat-card__value) {
    font-size: 25px;
  }
  .profile-layout {
    display: block;
    margin-top: 16px;
  }
  .profile-tabs {
    width: 100%;
    overflow-x: auto;
  }
  .profile-tabs button {
    flex: 1;
    justify-content: center;
    padding: 8px 9px;
    white-space: nowrap;
  }
  .profile-routes,
  .profile-teams {
    grid-template-columns: 1fr;
  }
  .profile-aside {
    display: none;
  }
  .profile-panel {
    min-height: 300px;
  }
}
</style>
