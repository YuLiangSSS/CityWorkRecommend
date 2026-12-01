<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, Calendar, Location, Tickets, UserFilled, Warning } from '@element-plus/icons-vue'
import SmartImage from '@/components/SmartImage.vue'
import { routesApi } from '@/api/routes'
import { teamsApi } from '@/api/teams'
import { useAuthStore } from '@/stores/auth'
import { formatDistance, formatDuration } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const formRef = ref(null)
const loading = ref(false)
const routes = ref([])
const selectedRoute = ref(null)

const form = reactive({
  routeId: route.query.routeId ? Number(route.query.routeId) : '',
  title: '',
  startTime: '',
  maxMembers: 6,
  meetingPoint: '',
  meetingLat: null,
  meetingLng: null,
  description: ''
})

const rules = {
  routeId: [{ required: true, message: '请选择一条路线', trigger: 'change' }],
  title: [{ required: true, message: '给队伍起个名字', trigger: 'blur' }, { min: 4, max: 30, message: '标题需为 4–30 个字', trigger: 'blur' }],
  startTime: [{ required: true, message: '选择集合时间', trigger: 'change' }],
  meetingPoint: [{ required: true, message: '填写集合地点', trigger: 'blur' }],
  description: [{ required: true, message: '简单介绍一下这次散步', trigger: 'blur' }, { min: 10, max: 300, message: '介绍需为 10–300 个字', trigger: 'blur' }]
}

const minDate = computed(() => new Date())

async function loadRoutes() {
  try {
    const data = await routesApi.search({ page: 1, size: 50 })
    routes.value = data.records || []
    if (form.routeId) await applyRoute(form.routeId)
  } catch (error) {
    ElMessage.error(error.message || '路线加载失败')
  }
}

async function applyRoute(id) {
  if (!id) {
    selectedRoute.value = null
    return
  }
  try {
    const data = await routesApi.getDetail(id)
    selectedRoute.value = data
    if (!form.meetingPoint && data.spots?.length) {
      form.meetingPoint = data.spots[0].name
      form.meetingLat = data.spots[0].lat
      form.meetingLng = data.spots[0].lng
    }
    if (!form.title) {
      form.title = `${data.title.split('·')[0].trim()}｜找同行的人`
    }
  } catch {
    selectedRoute.value = null
  }
}

watch(
  () => form.routeId,
  (value) => applyRoute(value)
)

async function submit() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    const data = await teamsApi.create({ ...form })
    const teamId = data.id || data.teamId
    ElMessage.success('队伍已创建，契约金 10 分已冻结')
    router.push(`/teams/${teamId}`)
  } catch (error) {
    ElMessage.error(error.message || '发起失败，请稍后重试')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="team-create-page">
    <div class="create-topbar">
      <button class="text-link" @click="router.back()"><ArrowLeft /> 返回组队大厅</button>
      <span>发起组队 · 契约金 10 信用分</span>
    </div>

    <div class="create-layout">
      <main class="create-main">
        <span class="eyebrow">Start a walk</span>
        <h1 class="display-title">发起一段<br /><em>刚刚好的同行。</em></h1>
        <p class="create-intro">不必把行程排得很满。选一条路，定一个时间，留一点空白给路上遇见的风和对话。</p>

        <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="create-form">
          <div class="form-section">
            <div class="form-section__head">
              <span>01</span>
              <div><h3>选一条想走的路</h3><p>路线会显示在队伍卡片上</p></div>
            </div>
            <el-form-item prop="routeId">
              <el-select v-model="form.routeId" filterable placeholder="搜索并选择路线" style="width: 100%">
                <el-option
                  v-for="item in routes"
                  :key="item.id"
                  :label="`${item.title} · ${item.city} · ${formatDistance(item.distance)}`"
                  :value="item.id"
                />
              </el-select>
            </el-form-item>
            <div v-if="selectedRoute" class="selected-route">
              <div class="selected-route__image">
                <SmartImage :src="selectedRoute.coverUrl" :alt="selectedRoute.title" :seed="selectedRoute.id" />
              </div>
              <div>
                <span>{{ selectedRoute.city }} · {{ selectedRoute.district }}</span>
                <strong>{{ selectedRoute.title }}</strong>
                <small>{{ formatDistance(selectedRoute.distance) }} / {{ formatDuration(selectedRoute.duration) }} / {{ selectedRoute.spots?.length }} 站</small>
              </div>
            </div>
          </div>

          <div class="form-section">
            <div class="form-section__head">
              <span>02</span>
              <div><h3>说说这次的计划</h3><p>用一两句话让人知道你将如何走路</p></div>
            </div>
            <div class="form-grid">
              <el-form-item prop="title" class="form-span-2">
                <template #label>队伍名称</template>
                <el-input v-model="form.title" maxlength="30" show-word-limit placeholder="例如：周末武康路｜拍照搭子" />
              </el-form-item>
              <el-form-item prop="startTime">
                <template #label>集合时间</template>
                <el-date-picker
                  v-model="form.startTime"
                  type="datetime"
                  value-format="YYYY-MM-DD HH:mm:ss"
                  placeholder="选择集合时间"
                  :disabled-date="(date) => date.getTime() < minDate.getTime() - 86400000"
                  style="width: 100%"
                />
              </el-form-item>
              <el-form-item label="人数上限">
                <el-input-number v-model="form.maxMembers" :min="2" :max="12" style="width: 100%" />
              </el-form-item>
              <el-form-item prop="meetingPoint" class="form-span-2">
                <template #label>集合地点</template>
                <el-input v-model="form.meetingPoint" placeholder="具体到地标或店铺门口，方便队友找到">
                  <template #prefix><Location /></template>
                </el-input>
              </el-form-item>
              <el-form-item prop="description" class="form-span-2">
                <template #label>队伍介绍</template>
                <el-input
                  v-model="form.description"
                  type="textarea"
                  :rows="4"
                  maxlength="300"
                  show-word-limit
                  placeholder="这次的节奏、想看的风景、希望遇见怎样的同行者…"
                />
              </el-form-item>
            </div>
          </div>

          <div class="credit-notice">
            <span class="credit-notice__icon"><Tickets /></span>
            <div>
              <strong>关于契约金</strong>
              <p>发起组队将冻结 10 信用分。正常完成行程后自动退还；出发前 24 小时内取消将按规则扣分。VIP 会员不限发起次数。</p>
            </div>
          </div>

          <div class="create-actions">
            <button type="button" class="btn btn--ghost" @click="router.back()">先不发起</button>
            <button type="button" class="btn btn--accent" :disabled="loading" @click="submit">
              {{ loading ? '正在创建…' : '创建队伍并冻结契约金' }}
            </button>
          </div>
        </el-form>
      </main>

      <aside class="create-aside">
        <div class="create-aside__card">
          <span class="eyebrow">Good to know</span>
          <h2>一次好的同行，<br />从认真约定开始。</h2>
          <div class="create-rule">
            <span>01</span>
            <div><strong>提前 10 分钟到</strong><p>给彼此留出寻找和打招呼的时间。</p></div>
          </div>
          <div class="create-rule">
            <span>02</span>
            <div><strong>把节奏说清楚</strong><p>拍照、慢走还是轻徒步，提前告诉队友。</p></div>
          </div>
          <div class="create-rule">
            <span>03</span>
            <div><strong>尊重每个人的边界</strong><p>不擅自拍摄人脸，不进入私人空间。</p></div>
          </div>
          <div class="create-aside__quote">“散步是一种把陌生人变成同路人的方式。”</div>
        </div>
        <div class="create-aside__mini">
          <UserFilled />
          <div><strong>{{ auth.currentUser?.nickname }}</strong><span>信用 {{ auth.currentUser?.creditScore }} · 可发起组队</span></div>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.team-create-page {
  min-height: 100vh;
  padding-bottom: 100px;
  background:
    radial-gradient(circle at 80% 8%, rgba(201, 167, 93, 0.08), transparent 22%),
    var(--ivory);
}

.create-topbar {
  display: flex;
  width: min(var(--content), calc(100% - 64px));
  align-items: center;
  justify-content: space-between;
  margin: 0 auto;
  padding: 25px 0;
  color: var(--muted);
  font-size: 9px;
  letter-spacing: 0.03em;
}

.create-topbar .text-link {
  border: 0;
  background: transparent;
  cursor: pointer;
}

.create-layout {
  display: grid;
  width: min(var(--content), calc(100% - 64px));
  grid-template-columns: minmax(0, 1fr) 330px;
  gap: 65px;
  margin: 0 auto;
  padding-top: 25px;
}

.create-main .display-title {
  margin-top: 12px;
  color: var(--forest-deep);
  font-size: clamp(42px, 4.5vw, 61px);
}

.create-main .display-title em {
  color: var(--terracotta);
  font-style: normal;
}

.create-intro {
  max-width: 520px;
  margin-top: 16px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.9;
}

.create-form {
  margin-top: 40px;
}

.form-section {
  margin-top: 26px;
  padding: 26px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--paper);
  box-shadow: var(--shadow-1);
}

.form-section__head {
  display: flex;
  align-items: flex-start;
  gap: 13px;
  margin-bottom: 21px;
}

.form-section__head > span {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 17px;
  font-style: italic;
}

.form-section__head h3 {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 600;
  line-height: 1.3;
}

.form-section__head p {
  margin-top: 2px;
  color: var(--muted);
  font-size: 9px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 16px;
}

.form-span-2 {
  grid-column: span 2;
}

.create-form :deep(.el-form-item__label) {
  padding-bottom: 6px;
  color: var(--ink-soft);
  font-size: 11px;
  font-weight: 650;
}

.create-form :deep(.el-input__wrapper),
.create-form :deep(.el-select__wrapper),
.create-form :deep(.el-textarea__inner) {
  border-radius: 11px;
  background: #fbf9f3;
}

.selected-route {
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 11px;
  border-radius: 14px;
  background: var(--ivory);
}

.selected-route__image {
  width: 79px;
  height: 60px;
  flex: 0 0 auto;
  overflow: hidden;
  border-radius: 9px;
}

.selected-route__image :deep(.smart-image),
.selected-route__image :deep(img) {
  height: 100%;
}

.selected-route > div:last-child {
  display: flex;
  flex-direction: column;
}

.selected-route span {
  color: var(--terracotta);
  font-size: 8px;
  letter-spacing: 0.08em;
}

.selected-route strong {
  margin: 2px 0;
  color: var(--forest-deep);
  font-size: 12px;
}

.selected-route small {
  color: var(--muted);
  font-size: 8px;
}

.credit-notice {
  display: flex;
  gap: 13px;
  margin-top: 20px;
  padding: 17px 19px;
  border: 1px dashed var(--gold);
  border-radius: 14px;
  background: var(--gold-soft);
}

.credit-notice__icon {
  display: grid;
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: rgba(201, 167, 93, 0.25);
  color: #8c682c;
}

.credit-notice__icon svg {
  width: 15px;
}

.credit-notice strong {
  color: #785a2a;
  font-size: 11px;
}

.credit-notice p {
  margin-top: 3px;
  color: #927444;
  font-size: 9px;
  line-height: 1.7;
}

.create-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 26px;
}

.create-aside {
  padding-top: 48px;
}

.create-aside__card {
  position: sticky;
  top: 100px;
  padding: 28px;
  border-radius: var(--radius-lg);
  background: var(--forest);
  color: var(--ivory);
}

.create-aside__card .eyebrow {
  color: var(--gold);
}

.create-aside__card h2 {
  margin-top: 10px;
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 500;
  line-height: 1.5;
}

.create-rule {
  display: flex;
  gap: 11px;
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px solid rgba(247, 243, 232, 0.13);
}

.create-rule > span {
  color: var(--gold);
  font-family: var(--font-display);
  font-size: 12px;
}

.create-rule strong {
  color: var(--ivory);
  font-size: 10px;
}

.create-rule p {
  margin-top: 3px;
  color: rgba(247, 243, 232, 0.48);
  font-size: 9px;
  line-height: 1.7;
}

.create-aside__quote {
  margin-top: 28px;
  padding-top: 18px;
  border-top: 1px solid rgba(247, 243, 232, 0.13);
  color: rgba(247, 243, 232, 0.42);
  font-family: var(--font-display);
  font-size: 12px;
  font-style: italic;
  line-height: 1.8;
}

.create-aside__mini {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 13px;
  padding: 13px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--paper);
}

.create-aside__mini > svg {
  width: 18px;
  color: var(--forest-3);
}

.create-aside__mini div {
  display: flex;
  flex-direction: column;
}

.create-aside__mini strong {
  color: var(--ink);
  font-size: 10px;
}

.create-aside__mini span {
  color: var(--muted);
  font-size: 8px;
}

@media (max-width: 900px) {
  .create-layout {
    grid-template-columns: 1fr 280px;
    gap: 30px;
  }
}

@media (max-width: 768px) {
  .team-create-page {
    padding-bottom: calc(var(--mobile-tab-height) + 40px);
  }
  .create-topbar,
  .create-layout {
    width: calc(100% - 32px);
  }
  .create-topbar {
    padding: 18px 0;
  }
  .create-topbar > span {
    display: none;
  }
  .create-layout {
    display: block;
    padding-top: 14px;
  }
  .create-main .display-title {
    font-size: 39px;
  }
  .create-intro {
    font-size: 12px;
  }
  .create-form {
    margin-top: 27px;
  }
  .form-section {
    padding: 19px;
  }
  .form-grid {
    display: block;
  }
  .create-actions {
    flex-direction: column-reverse;
  }
  .create-actions .btn {
    width: 100%;
  }
  .create-aside {
    display: none;
  }
}
</style>
