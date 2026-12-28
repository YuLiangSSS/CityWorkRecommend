<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, EditPen, View, Bottom, Top, Delete, RefreshRight, Location } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import SmartImage from '@/components/SmartImage.vue'
import EmptyState from '@/components/EmptyState.vue'
import TencentMapPicker from '@/components/TencentMapPicker.vue'
import { adminApi } from '@/api/admin'
import { difficultyText, formatDistance, formatDuration } from '@/utils/format'

const loading = ref(true)
const routes = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(8)
const filters = reactive({ keyword: '', status: '', source: '' })
const dialogOpen = ref(false)
const editingId = ref(null)
const saving = ref(false)
const formRef = ref(null)
const coverOptions = [
  '/covers/westlake.svg',
  '/covers/wukang.svg',
  '/covers/suzhoucreek.svg',
  '/covers/longjing.svg',
  '/covers/tianzifang.svg',
  '/covers/bund.svg',
  '/covers/nanshan.svg',
  '/covers/wetland.svg'
]

const emptyForm = () => ({
  title: '',
  subtitle: '',
  city: '杭州',
  district: '',
  coverUrl: '/covers/westlake.svg',
  distance: 3,
  duration: 90,
  difficulty: '轻松',
  calories: 200,
  tags: '',
  summary: '',
  description: '',
  tips: '',
  status: 'PUBLISHED',
  spots: [{ name: '', lat: '', lng: '', description: '', stayMinutes: 15 }]
})
const form = reactive(emptyForm())

const tagsText = ref('')
const statCounts = reactive({ official: 0, pending: 0 })
const cityOptions = ['杭州', '上海', '北京', '南京', '成都', '西安', '厦门', '青岛', '苏州', '重庆', '广州', '大理', '柳州']

async function loadRoutes() {
  loading.value = true
  try {
    const data = await adminApi.getRoutes({
      keyword: filters.keyword || undefined,
      status: filters.status || undefined,
      official: filters.source === 'official' ? true : (filters.source === 'custom' ? false : undefined),
      page: page.value,
      size: size.value
    })
    routes.value = data.records || []
    total.value = data.total || 0
  } catch (error) {
    ElMessage.error(error.message || '路线库加载失败')
  } finally {
    loading.value = false
  }
}

async function loadCounts() {
  try {
    const [official, pending] = await Promise.all([
      adminApi.getRoutes({ official: true, page: 1, size: 1 }),
      adminApi.getRoutes({ status: 'PENDING', official: false, page: 1, size: 1 })
    ])
    statCounts.official = official.total || 0
    statCounts.pending = pending.total || 0
  } catch (error) {}
}

function search() {
  page.value = 1
  loadRoutes()
}

function resetFilters() {
  filters.keyword = ''
  filters.status = ''
  filters.source = ''
  page.value = 1
  loadRoutes()
}

function onMapPick(point) {
  form.spots.push({ name: '', lat: point.lat, lng: point.lng, description: '', stayMinutes: 15 })
  ElMessage.success(`已在地图上添加第 ${form.spots.length} 个打卡点，请填写名称`)
}

async function approveCustomRoute(route) {
  try {
    await ElMessageBox.confirm(`确认通过「${route.title}」并上线？`, '通过自定义路线', { confirmButtonText: '确认通过', cancelButtonText: '取消', type: 'warning' })
    await adminApi.reviewCustomRoute(route.id, { approve: true, reason: '管理员复核通过' })
    ElMessage.success('已通过，自定义路线已上线')
    loadRoutes()
    loadCounts()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}

async function rejectCustomRoute(route) {
  try {
    const { value } = await ElMessageBox.prompt('填写驳回原因，会通知用户并返还本次自定义路线次数。', '驳回自定义路线', {
      inputPlaceholder: '例如：路线节点跨度过大，不符合 CityWalk',
      confirmButtonText: '确认驳回',
      cancelButtonText: '取消'
    })
    await adminApi.reviewCustomRoute(route.id, { approve: false, reason: value || '管理员复核不通过' })
    ElMessage.success('已驳回，次数已返还')
    loadRoutes()
    loadCounts()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}

function openCreate() {
  editingId.value = null
  Object.assign(form, emptyForm())
  tagsText.value = ''
  dialogOpen.value = true
}

function openEdit(route) {
  editingId.value = route.id
  Object.assign(form, {
    title: route.title || '',
    subtitle: route.subtitle || '',
    city: route.city || '杭州',
    district: route.district || '',
    coverUrl: route.coverUrl || '/covers/westlake.svg',
    distance: Number(route.distance) || 0,
    duration: Number(route.duration) || 0,
    difficulty: difficultyText(route.difficultyKey || route.difficulty),
    calories: Number(route.calories) || 0,
    tags: route.tags || '',
    summary: route.summary || '',
    description: route.description || '',
    tips: route.tips || '',
    status: route.status || 'PUBLISHED',
    spots: (route.spots || []).length
      ? route.spots.map((spot) => ({
          id: spot.id,
          name: spot.name,
          lat: spot.lat,
          lng: spot.lng,
          description: spot.description,
          stayMinutes: spot.stayMinutes || 15
        }))
      : [{ name: '', lat: '', lng: '', description: '', stayMinutes: 15 }]
  })
  tagsText.value = Array.isArray(route.tags) ? route.tags.join('、') : route.tags || ''
  dialogOpen.value = true
}

function addSpot() {
  form.spots.push({ name: '', lat: '', lng: '', description: '', stayMinutes: 15 })
}

function removeSpot(index) {
  if (form.spots.length <= 1) {
    ElMessage.warning('至少保留一个途经点')
    return
  }
  form.spots.splice(index, 1)
}

function validateForm() {
  if (!form.title.trim()) return '请填写路线标题'
  if (!form.city) return '请选择城市'
  if (!form.distance || !form.duration) return '请填写距离与预计时长'
  if (!form.summary.trim()) return '请填写路线摘要'
  if (!form.spots.length || form.spots.some((spot) => !spot.name || !spot.lat || !spot.lng)) {
    return '请完整填写每个途经点的名称与经纬度'
  }
  return ''
}

async function saveRoute() {
  const message = validateForm()
  if (message) {
    ElMessage.warning(message)
    return
  }
  saving.value = true
  const difficultyMap = { 轻松: 'EASY', 适中: 'MODERATE', 进阶: 'HARD' }
  const payload = {
    ...form,
    distance: Number(form.distance),
    duration: Number(form.duration),
    calories: Number(form.calories),
    tags: tagsText.value
      .split(/[、,，]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
    difficultyKey: difficultyMap[form.difficulty],
    images: [form.coverUrl],
    spots: form.spots.map((spot, index) => ({
      ...spot,
      id: spot.id || Date.now() + index,
      order: index + 1,
      lat: Number(spot.lat),
      lng: Number(spot.lng),
      stayMinutes: Number(spot.stayMinutes) || 15
    }))
  }
  try {
    if (editingId.value) {
      await adminApi.updateRoute(editingId.value, payload)
      ElMessage.success('路线已更新')
    } else {
      await adminApi.createRoute(payload)
      ElMessage.success('路线已新增')
    }
    dialogOpen.value = false
    loadRoutes()
  } catch (error) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function toggleStatus(route) {
  const next = route.status === 'PUBLISHED' ? 'OFFLINE' : 'PUBLISHED'
  try {
    await ElMessageBox.confirm(
      next === 'OFFLINE' ? `下架后「${route.title}」将不在用户端展示，确认？` : `确认上架「${route.title}」？`,
      next === 'OFFLINE' ? '下架路线' : '上架路线',
      { confirmButtonText: '确认', cancelButtonText: '取消', type: 'warning' }
    )
    await adminApi.updateRouteStatus(route.id, next)
    route.status = next
    ElMessage.success(next === 'OFFLINE' ? '路线已下架' : '路线已上架')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}

onMounted(() => {
  loadRoutes()
  loadCounts()
})
</script>

<template>
  <div class="admin-routes">
    <AdminPageHeader eyebrow="Official route library" title="官方路线库" description="维护全国 CityWalk 官方路线与途经点；VIP 用户提交的自定义路线在这里复核。">
      <button class="route-btn route-btn--ghost" @click="loadRoutes"><RefreshRight /> 刷新</button>
      <button class="route-btn" @click="openCreate"><Plus /> 新增路线</button>
    </AdminPageHeader>

    <section class="route-stats">
      <div><span>路线总数</span><strong>{{ total }}</strong><small>含上架与下架</small></div>
      <div><span>官方路线</span><strong>{{ statCounts.official }}</strong><small>默认归属官方</small></div>
      <div><span>待审核自定义</span><strong>{{ statCounts.pending }}</strong><small>VIP 用户提交</small></div>
      <div><span>平均评分</span><strong>4.7</strong><small>来自真实漫步者</small></div>
      <div class="route-stats__tip"><Location /> 新路线发布后会立即进入用户端检索与推荐池。</div>
    </section>

    <section class="admin-card">
      <div class="route-filter">
        <div class="route-search"><Search /><input v-model="filters.keyword" placeholder="搜索路线名称或城市" @keydown.enter="search" /></div>
        <el-select v-model="filters.status" placeholder="上下架状态" clearable @change="search">
          <el-option label="已上架" value="PUBLISHED" />
          <el-option label="已下架" value="OFFLINE" />
          <el-option label="待审核（自定义）" value="PENDING" />
          <el-option label="已驳回（自定义）" value="REJECTED" />
        </el-select>
        <el-select v-model="filters.source" placeholder="路线来源" clearable @change="search">
          <el-option label="官方路线" value="official" />
          <el-option label="用户自定义" value="custom" />
        </el-select>
        <button class="route-btn route-btn--primary" @click="search">查询</button>
        <button class="route-btn route-btn--text" @click="resetFilters">重置</button>
      </div>

      <el-table v-loading="loading" :data="routes" row-key="id">
        <el-table-column label="路线" min-width="260">
          <template #default="{ row }">
            <div class="route-cell">
              <div class="route-cell__cover"><SmartImage :src="row.coverUrl" :alt="row.title" :seed="row.id" /></div>
              <div><strong>{{ row.title }}</strong><span>{{ row.subtitle }}</span></div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="city" label="城市" width="80" />
        <el-table-column label="来源" width="100">
          <template #default="{ row }">{{ row.official ? '官方' : '用户自定义' }}</template>
        </el-table-column>
        <el-table-column label="距离 / 时长" width="180">
          <template #default="{ row }">{{ formatDistance(row.distance) }} · {{ formatDuration(row.duration) }}</template>
        </el-table-column>
        <el-table-column label="难度" width="80">
          <template #default="{ row }">{{ difficultyText(row.difficultyKey || row.difficulty) }}</template>
        </el-table-column>
        <el-table-column label="途经点" width="80">
          <template #default="{ row }">{{ row.spots?.length || row.spotCount || 0 }} 站</template>
        </el-table-column>
        <el-table-column label="热度" width="90">
          <template #default="{ row }">{{ row.viewCount || 0 }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <span class="publish-status" :class="{ 'is-offline': row.status === 'OFFLINE' || row.status === 'REJECTED' }">{{ row.status === 'PUBLISHED' ? '已上架' : row.status === 'OFFLINE' ? '已下架' : row.status === 'PENDING' ? '待审核' : row.status === 'REJECTED' ? '已驳回' : row.status }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="185" fixed="right">
          <template #default="{ row }">
            <div class="route-actions">
              <template v-if="!row.official && row.status === 'PENDING'">
                <button @click="approveCustomRoute(row)">通过</button>
                <button class="is-danger" @click="rejectCustomRoute(row)">驳回</button>
              </template>
              <template v-else>
                <button @click="openEdit(row)"><EditPen /> 编辑</button>
                <button :class="{ 'is-danger': row.status === 'PUBLISHED' }" @click="toggleStatus(row)">
                  <Bottom v-if="row.status === 'PUBLISHED'" /><Top v-else />
                  {{ row.status === 'PUBLISHED' ? '下架' : '上架' }}
                </button>
              </template>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <EmptyState title="路线库还没有内容" description="点击右上角新增一条官方路线。" compact />
        </template>
      </el-table>
      <div class="route-pagination">
        <el-pagination background layout="prev, pager, next" :total="total" :page-size="size" :current-page="page" @current-change="(value) => { page = value; loadRoutes() }" />
      </div>
    </section>

    <el-dialog v-model="dialogOpen" :title="editingId ? '编辑官方路线' : '新增官方路线'" width="860px" class="route-dialog">
      <div class="route-form">
        <div class="route-form__section">
          <span class="route-form__section-label">01 · 基础信息</span>
          <div class="route-form__grid">
            <div class="span-2"><label class="field-label">路线标题</label><el-input v-model="form.title" maxlength="40" placeholder="例如：西湖十景 · 晨雾漫行" /></div>
            <div class="span-2"><label class="field-label">副标题</label><el-input v-model="form.subtitle" maxlength="60" placeholder="用一句话说清这条路的味道" /></div>
            <div><label class="field-label">城市</label><el-select v-model="form.city" style="width: 100%"><el-option v-for="city in cityOptions" :key="city" :label="city" :value="city" /></el-select></div>
            <div><label class="field-label">区域</label><el-input v-model="form.district" placeholder="西湖区 / 徐汇区" /></div>
            <div><label class="field-label">距离（km）</label><el-input-number v-model="form.distance" :min="0.1" :step="0.1" :precision="1" style="width: 100%" /></div>
            <div><label class="field-label">预计时长（分钟）</label><el-input-number v-model="form.duration" :min="10" :step="5" style="width: 100%" /></div>
            <div><label class="field-label">难度</label><el-select v-model="form.difficulty" style="width: 100%"><el-option label="轻松" value="轻松" /><el-option label="适中" value="适中" /><el-option label="进阶" value="进阶" /></el-select></div>
            <div><label class="field-label">预计消耗（kcal）</label><el-input-number v-model="form.calories" :min="0" style="width: 100%" /></div>
            <div class="span-2"><label class="field-label">主题标签（用顿号或逗号分隔）</label><el-input v-model="tagsText" placeholder="建筑人文、城市摄影、咖啡小店" /></div>
            <div class="span-2"><label class="field-label">封面图</label><input v-model="form.coverUrl" class="form-control" placeholder="/covers/westlake.svg 或上传后的图片 URL" /></div>
            <div class="span-2 cover-options">
              <button v-for="cover in coverOptions" :key="cover" :class="{ 'is-active': form.coverUrl === cover }" @click="form.coverUrl = cover">
                <SmartImage :src="cover" alt="封面选项" :seed="cover" />
              </button>
            </div>
            <div class="span-2"><label class="field-label">一句话推荐</label><el-input v-model="form.summary" type="textarea" :rows="2" maxlength="160" show-word-limit placeholder="会展示在路线卡片与推荐理由中" /></div>
            <div class="span-2"><label class="field-label">详细介绍</label><el-input v-model="form.description" type="textarea" :rows="4" maxlength="1000" show-word-limit /></div>
            <div class="span-2"><label class="field-label">散步提示</label><el-input v-model="form.tips" placeholder="穿着、天气、开放时间等提示" /></div>
            <div><label class="field-label">上架状态</label><el-select v-model="form.status" style="width: 100%"><el-option label="上架" value="PUBLISHED" /><el-option label="下架" value="OFFLINE" /></el-select></div>
          </div>
        </div>

        <div class="route-form__section">
          <div class="route-form__section-head">
            <span class="route-form__section-label">02 · 途经点编辑</span>
            <button class="route-add-spot" @click="addSpot"><Plus /> 添加途经点</button>
          </div>
          <div class="spot-editor">
            <div v-for="(spot, index) in form.spots" :key="index" class="spot-editor__row">
              <div class="spot-editor__index">{{ String(index + 1).padStart(2, '0') }}</div>
              <div class="spot-editor__fields">
                <el-input v-model="spot.name" placeholder="途经点名称" />
                <el-input v-model="spot.lat" placeholder="纬度 lat" />
                <el-input v-model="spot.lng" placeholder="经度 lng" />
                <el-input v-model="spot.stayMinutes" placeholder="停留 min" />
                <el-input v-model="spot.description" placeholder="一句描述" class="spot-editor__desc" />
              </div>
              <button class="spot-editor__remove" @click="removeSpot(index)"><Delete /></button>
            </div>
          </div>
          <p class="route-form__hint">也可直接按顺序填写；保存时会自动生成 order 与点位 id，地图使用 GCJ-02 坐标。</p>
        </div>

        <div class="route-form__section">
          <div class="route-form__section-head"><span class="route-form__section-label">03 · 腾讯地图选点</span></div>
          <TencentMapPicker :spots="form.spots" :height="300" @pick="onMapPick" />
          <p class="route-form__hint">点击腾讯地图任意位置，会自动追加一个打卡点；请在 02 中补全名称与描述。需要配置服务端 TENCENT_MAP_KEY（app.tencent.map-key）并配置域名白名单。</p>
        </div>
      </div>
      <template #footer>
        <button class="route-btn route-btn--ghost" @click="dialogOpen = false">取消</button>
        <button class="route-btn" :disabled="saving" @click="saveRoute">{{ saving ? '保存中…' : '保存路线' }}</button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.route-btn {
  display: inline-flex;
  height: 41px;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 0 16px;
  border: 1px solid var(--forest);
  border-radius: 10px;
  background: var(--forest);
  color: #fffdf7;
  font-size: 13px;
  cursor: pointer;
}

.route-btn svg {
  width: 14px;
}

.route-btn--ghost {
  border-color: #ddd6c8;
  background: #fffdf7;
  color: var(--forest);
}

.route-btn--primary {
  background: var(--forest);
}

.route-btn--text {
  border: 0;
  background: transparent;
  color: #5f6b63;
}

.route-stats {
  display: flex;
  align-items: center;
  gap: 42px;
  margin-bottom: 17px;
  padding: 18px 24px;
  border: 1px solid #e2dccf;
  border-radius: 14px;
  background: #fffdf7;
}

.route-stats > div {
  display: flex;
  flex-direction: column;
}

.route-stats span {
  color: #5f6b63;
  font-size: 12px;
}

.route-stats strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 500;
  line-height: 1.2;
}

.route-stats small {
  color: #7a7365;
  font-size: 11px;
}

.route-stats__tip {
  flex-direction: row !important;
  align-items: center;
  gap: 6px;
  margin-left: auto;
  color: #8c9c90;
  font-size: 12px;
}

.route-stats__tip svg {
  width: 14px;
  color: var(--terracotta);
}

.admin-card {
  overflow: hidden;
  border: 1px solid #e2dccf;
  border-radius: 16px;
  background: #fffdf7;
}

.route-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  padding: 16px 19px;
  border-bottom: 1px solid #eee8dc;
}

.route-search {
  display: flex;
  width: 264px;
  height: 41px;
  align-items: center;
  gap: 6px;
  padding: 0 12px;
  border: 1px solid #ddd6c8;
  border-radius: 10px;
  background: #faf7ef;
}

.route-search svg {
  width: 14px;
  color: #5f6b63;
}

.route-search input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: 13px;
}

.route-filter :deep(.el-select) {
  width: 150px;
}

.route-filter :deep(.el-select__wrapper) {
  min-height: 41px;
  border-radius: 10px;
  font-size: 13px;
}

.admin-card :deep(.el-table) {
  --el-table-header-bg-color: #faf8f1;
  --el-table-border-color: #eee8dc;
  font-size: 13px;
}

.admin-card :deep(.el-table th.el-table__cell) {
  color: #5a685e;
  font-size: 12px;
}

.route-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.route-cell__cover {
  width: 64px;
  height: 47px;
  flex: 0 0 auto;
  overflow: hidden;
  border-radius: 7px;
}

.route-cell__cover :deep(.smart-image),
.route-cell__cover :deep(img) {
  height: 100%;
}

.route-cell div:last-child {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.route-cell strong {
  overflow: hidden;
  color: var(--ink);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.route-cell span {
  overflow: hidden;
  color: #5f6b63;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.publish-status {
  padding: 2px 8px;
  border-radius: 119px;
  background: #eaf3ec;
  color: #527a5f;
  font-size: 12px;
}

.publish-status.is-offline {
  background: #f2eee4;
  color: #6b7469;
}

.route-actions {
  display: flex;
  gap: 8px;
}

.route-actions button {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--forest);
  font-size: 12px;
  cursor: pointer;
}

.route-actions button.is-danger {
  color: var(--terracotta);
}

.route-actions svg {
  width: 12px;
}

.route-pagination {
  display: flex;
  justify-content: flex-end;
  padding: 14px 19px;
  border-top: 1px solid #eee8dc;
}

.route-form__section + .route-form__section {
  margin-top: 26px;
  padding-top: 23px;
  border-top: 1px dashed #e5dfd1;
}

.route-form__section-label {
  display: block;
  margin-bottom: 14px;
  color: #8f682c;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.12em;
}

.route-form__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px 14px;
}

.route-form__grid .span-2 {
  grid-column: span 2;
}

.route-form__grid .field-label {
  margin-bottom: 5px;
  font-size: 12px;
}

.route-form__grid :deep(.el-input__wrapper),
.route-form__grid :deep(.el-select__wrapper),
.route-form__grid :deep(.el-textarea__inner),
.route-form__grid :deep(.el-input-number) {
  border-radius: 8px;
  font-size: 13px;
}

.cover-options {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.cover-options button {
  width: 71px;
  height: 48px;
  overflow: hidden;
  padding: 0;
  border: 2px solid transparent;
  border-radius: 7px;
  background: transparent;
  cursor: pointer;
}

.cover-options button.is-active {
  border-color: var(--terracotta);
}

.cover-options :deep(.smart-image),
.cover-options :deep(img) {
  height: 100%;
}

.route-form__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.route-add-spot {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 5px 10px;
  border: 1px dashed #b9b0a2;
  border-radius: 6px;
  background: transparent;
  color: var(--forest);
  font-size: 12px;
  cursor: pointer;
}

.route-add-spot svg {
  width: 12px;
}

.spot-editor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.spot-editor__row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 10px;
  background: #faf8f1;
}

.spot-editor__index {
  width: 25px;
  flex: 0 0 auto;
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 17px;
  font-style: italic;
  text-align: center;
}

.spot-editor__fields {
  display: grid;
  flex: 1;
  grid-template-columns: 1.3fr 0.8fr 0.8fr 0.55fr 1.7fr;
  gap: 7px;
}

.spot-editor__fields :deep(.el-input__wrapper) {
  border-radius: 7px;
  font-size: 12px;
}

.spot-editor__remove {
  display: grid;
  width: 29px;
  height: 29px;
  padding: 0;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: #677168;
  cursor: pointer;
}

.spot-editor__remove:hover {
  background: #f8e3dd;
  color: var(--danger);
}

.spot-editor__remove svg {
  width: 14px;
}

.route-form__hint {
  margin-top: 8px;
  color: #677168;
  font-size: 12px;
}

@media (max-width: 900px) {
  .route-form__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .route-form__grid .span-2 {
    grid-column: span 2;
  }
  .spot-editor__fields {
    grid-template-columns: repeat(2, 1fr);
  }
  .spot-editor__desc {
    grid-column: span 2;
  }
}

@media (max-width: 768px) {
  .route-stats {
    flex-wrap: wrap;
    gap: 20px;
    padding: 16px;
  }
  .route-stats__tip {
    width: 100%;
    margin-left: 0;
  }
  .route-search {
    width: 100%;
  }
  .route-form__grid {
    grid-template-columns: 1fr;
  }
  .route-form__grid .span-2 {
    grid-column: span 1;
  }
  .spot-editor__row {
    align-items: flex-start;
  }
  .spot-editor__fields {
    grid-template-columns: 1fr;
  }
  .spot-editor__desc {
    grid-column: span 1;
  }
}
</style>
