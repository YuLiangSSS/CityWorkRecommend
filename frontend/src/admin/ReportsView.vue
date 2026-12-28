<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Warning, Check, RefreshRight, View } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { adminApi } from '@/api/admin'
import { formatDate } from '@/utils/format'

const loading = ref(true)
const reports = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const activeStatus = ref('PENDING')
const handleOpen = ref(false)
const selectedReport = ref(null)
const submitLoading = ref(false)
const form = reactive({ result: '', action: 'CONTENT_OFFLINE', creditDelta: -5, status: 'RESOLVED' })
const statCounts = reactive({ pending: 0, auto: 0 })

const statusTabs = [
  { value: 'PENDING', label: '待人工复核' },
  { value: 'AUTO_RESOLVED', label: '自动审核办结' },
  { value: 'RESOLVED', label: '人工复核办结' },
  { value: 'CLOSED', label: '已驳回' },
  { value: '', label: '全部' }
]

const typeMap = { POST: '动态', USER: '用户', ROUTE: '路线', TEAM: '队伍', COMMENT: '评论' }
const statusMap = { PENDING: '待复核', AUTO_RESOLVED: '自动办结', RESOLVED: '人工办结', CLOSED: '已驳回', HANDLED: '已办结' }
const autoMap = { BLOCK: '自动审核：违规拦截', REVIEW: '自动审核：疑似违规', PASS: '自动审核：未见明显异常', ERROR: '自动审核：接口异常', NOT_CONFIGURED: '自动审核：未配置（转人工）' }

const actionOptions = computed(() => {
  const type = selectedReport.value?.targetType
  const none = { value: 'NONE', label: '无需处置（驳回举报）' }
  const warn = { value: 'WARNING', label: '仅警告相关用户' }
  if (type === 'USER') {
    return [
      { value: 'USER_FROZEN', label: '冻结账号（限制登录）' },
      { value: 'USER_BANNED', label: '封禁账号' },
      warn,
      none
    ]
  }
  if (type === 'TEAM') {
    return [{ value: 'TEAM_DISSOLVED', label: '解散违规队伍' }, warn, none]
  }
  if (type === 'COMMENT') {
    return [{ value: 'COMMENT_OFFLINE', label: '下架违规评论' }, warn, none]
  }
  return [{ value: 'CONTENT_OFFLINE', label: '下架对应内容' }, warn, none]
})

function reportStatusText(value) { return statusMap[value] || value || '—' }
function reportStatusClass(value) {
  if (value === 'PENDING') return 'is-pending'
  if (value === 'AUTO_RESOLVED') return 'is-auto'
  return 'is-handled'
}
function autoStatusText(value) { return autoMap[value] || value || '—' }

async function loadReports() {
  loading.value = true
  try {
    const data = await adminApi.getReports({ status: activeStatus.value || undefined, page: page.value, size: size.value })
    reports.value = data.records || []
    total.value = data.total || 0
  } catch (error) {
    ElMessage.error(error.message || '举报列表加载失败')
  } finally {
    loading.value = false
  }
}

async function loadStats() {
  try {
    const [pending, auto] = await Promise.all([
      adminApi.getReports({ status: 'PENDING', page: 1, size: 1 }),
      adminApi.getReports({ status: 'AUTO_RESOLVED', page: 1, size: 1 })
    ])
    statCounts.pending = pending.total || 0
    statCounts.auto = auto.total || 0
  } catch (error) {}
}

function switchStatus(value) {
  activeStatus.value = value
  page.value = 1
  loadReports()
}

function openHandle(report) {
  selectedReport.value = report
  form.result = '经复核，举报属实，内容违规'
  form.action = report.targetType === 'USER' ? 'USER_FROZEN' : report.targetType === 'TEAM' ? 'TEAM_DISSOLVED' : report.targetType === 'COMMENT' ? 'COMMENT_OFFLINE' : 'CONTENT_OFFLINE'
  form.creditDelta = -5
  form.status = 'RESOLVED'
  handleOpen.value = true
}

async function submitHandle() {
  submitLoading.value = true
  try {
    await adminApi.handleReport(selectedReport.value.id, { ...form })
    selectedReport.value.status = form.status
    handleOpen.value = false
    ElMessage.success('举报复核已办结')
    loadReports()
  } catch (error) {
    ElMessage.error(error.message || '处理失败')
  } finally {
    submitLoading.value = false
  }
}

onMounted(() => {
  loadReports()
  loadStats()
})
</script>

<template>
  <div class="admin-reports">
    <AdminPageHeader eyebrow="Report tickets" title="举报工单" description="举报先经自动审核：明确违规自动办结，其余进入人工复核并作出处置。">
      <button class="reports-refresh" @click="loadReports"><RefreshRight /> 刷新</button>
    </AdminPageHeader>

    <div class="report-stats">
      <div class="report-stat"><span class="report-stat__icon is-orange"><Warning /></span><div><strong>{{ total }}</strong><small>当前列表工单</small></div></div>
      <div class="report-stat"><span class="report-stat__icon is-green"><Check /></span><div><strong>{{ statCounts.auto }}</strong><small>自动审核已办结</small></div></div>
      <div class="report-stat"><span class="report-stat__icon is-gold"><RefreshRight /></span><div><strong>{{ statCounts.pending }}</strong><small>待人工复核</small></div></div>
      <p>自动审核判定违规的内容已直接处置；只有待人工复核的工单才需要在这里复核。复核完成后可下架内容、冻结或封禁账号。</p>
    </div>

    <div class="reports-toolbar">
      <div class="report-tabs">
        <button v-for="tab in statusTabs" :key="tab.value" :class="{ 'is-active': activeStatus === tab.value }" @click="switchStatus(tab.value)">{{ tab.label }}</button>
      </div>
      <span>共 {{ total }} 条工单</span>
    </div>

    <div v-loading="loading" class="report-list">
      <article v-for="report in reports" :key="report.id" class="report-card" :class="{ 'is-handled': report.status !== 'PENDING' }">
        <div class="report-card__left">
          <span class="report-card__type">{{ typeMap[report.targetType] || report.targetType }}</span>
          <span class="report-card__status" :class="reportStatusClass(report.status)">{{ reportStatusText(report.status) }}</span>
        </div>
        <div class="report-card__content">
          <div class="report-card__head">
            <h3>{{ report.targetName }}</h3>
            <span>工单 #{{ String(report.id).padStart(4, '0') }}</span>
          </div>
          <div class="report-card__meta">
            <span>举报原因：<strong>{{ report.reason }}</strong></span>
            <span>举报人：{{ report.reporter }}</span>
            <span>{{ formatDate(report.createdAt, true) }}</span>
          </div>
          <p>{{ report.detail || report.reason }}</p>
          <div v-if="report.autoStatus" class="report-card__auto">
            <span class="report-card__auto-tag" :class="'is-' + String(report.autoStatus).toLowerCase()">{{ autoStatusText(report.autoStatus) }}</span>
            <span class="report-card__auto-text">{{ report.autoResult || '—' }}</span>
          </div>
          <div v-if="report.actionResult" class="report-card__result"><Check />自动处置：{{ report.actionResult }}</div>
          <div v-if="report.handleResult && report.status !== 'PENDING'" class="report-card__result"><Check />处理结论：{{ report.handleResult }}</div>
        </div>
        <div class="report-card__actions">
          <button v-if="report.status === 'PENDING'" class="report-action" @click="openHandle(report)"><View /> 复核处理</button>
          <button v-else class="report-action is-done" disabled><Check /> {{ reportStatusText(report.status) }}</button>
        </div>
      </article>
      <EmptyState v-if="!reports.length && !loading" title="这里很干净" description="没有符合条件的举报工单。" compact />
    </div>

    <div class="report-pagination">
      <el-pagination background layout="prev, pager, next" :total="total" :page-size="size" :current-page="page" @current-change="(value) => { page = value; loadReports() }" />
    </div>

    <el-dialog v-model="handleOpen" title="复核举报工单" width="520px">
      <div v-if="selectedReport" class="handle-dialog">
        <div class="handle-dialog__report">
          <span class="report-card__type">{{ typeMap[selectedReport.targetType] }}</span>
          <div><strong>{{ selectedReport.targetName }}</strong><small>{{ selectedReport.reason }} · {{ selectedReport.reporter }} 举报 · 自动审核 {{ autoStatusText(selectedReport.autoStatus) }}</small></div>
        </div>
        <div v-if="selectedReport.autoResult" class="handle-dialog__auto">自动审核详情：{{ selectedReport.autoResult }}</div>
        <label class="field-label">复核结论</label>
        <el-input v-model="form.result" type="textarea" :rows="2" maxlength="200" placeholder="填写复核结论，将同步给举报人与被处置用户" />
        <label class="field-label">处置措施</label>
        <el-select v-model="form.action" style="width: 100%">
          <el-option v-for="option in actionOptions" :key="option.value" :label="option.label" :value="option.value" />
        </el-select>
        <label class="field-label">信用分扣减</label>
        <div class="handle-dialog__credit">
          <el-input-number v-model="form.creditDelta" :min="-50" :max="0" />
          <span>负数表示对违规用户扣分，0 表示不调整</span>
        </div>
        <label class="field-label">工单状态</label>
        <el-radio-group v-model="form.status">
          <el-radio label="RESOLVED">复核办结</el-radio>
          <el-radio label="CLOSED">驳回并关闭</el-radio>
        </el-radio-group>
        <p class="handle-dialog__note">确认后该举报完整结束。选择「下架对应内容」将下架帖子/路线；选择「冻结账号 / 封禁账号」将限制目标账号登录。处理结果同步举报人、被处置用户并写入审计日志。</p>
      </div>
      <template #footer>
        <button class="handle-btn handle-btn--ghost" @click="handleOpen = false">取消</button>
        <button class="handle-btn" :disabled="submitLoading" @click="submitHandle">{{ submitLoading ? '处理中…' : '确认复核' }}</button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.reports-refresh {
  display: inline-flex;
  height: 41px;
  align-items: center;
  gap: 5px;
  padding: 0 14px;
  border: 1px solid #ddd6c8;
  border-radius: 10px;
  background: #fffdf7;
  color: var(--forest);
  font-size: 13px;
  cursor: pointer;
}

.reports-refresh svg {
  width: 14px;
}

.report-stats {
  display: flex;
  align-items: center;
  gap: 34px;
  margin-bottom: 19px;
  padding: 19px 24px;
  border: 1px solid #e2dccf;
  border-radius: 14px;
  background: #fffdf7;
}

.report-stat {
  display: flex;
  align-items: center;
  gap: 11px;
}

.report-stat__icon {
  display: grid;
  width: 42px;
  height: 42px;
  place-items: center;
  border-radius: 50%;
}

.report-stat__icon svg {
  width: 19px;
}

.report-stat__icon.is-orange {
  background: #f8e7df;
  color: var(--terracotta);
}

.report-stat__icon.is-green {
  background: #e9f2eb;
  color: #4f856a;
}

.report-stat__icon.is-gold {
  background: #f4ebd6;
  color: #a27c36;
}

.report-stat div {
  display: flex;
  flex-direction: column;
}

.report-stat strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 27px;
  font-weight: 500;
  line-height: 1.1;
}

.report-stat small {
  color: #5f6b63;
  font-size: 12px;
}

.report-stats > p {
  max-width: 468px;
  margin-left: auto;
  color: #677168;
  font-size: 12px;
  line-height: 1.7;
}

.reports-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 13px;
}

.report-tabs {
  display: flex;
  gap: 5px;
  padding: 4px;
  border-radius: 10px;
  background: #fffdf7;
}

.report-tabs button {
  padding: 7px 14px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: #5f6b63;
  font-size: 12px;
  cursor: pointer;
}

.report-tabs button.is-active {
  background: var(--forest);
  color: #fffdf7;
}

.reports-toolbar > span {
  color: #677168;
  font-size: 12px;
}

.report-list {
  min-height: 300px;
}

.report-card {
  display: flex;
  gap: 19px;
  margin-bottom: 12px;
  padding: 22px;
  border: 1px solid #e2dccf;
  border-radius: 14px;
  background: #fffdf7;
  transition: box-shadow 0.2s ease;
}

.report-card:hover {
  box-shadow: 0 7px 20px rgba(30, 54, 43, 0.05);
}

.report-card.is-handled {
  opacity: 0.72;
}

.report-card__left {
  display: flex;
  width: 53px;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.report-card__type {
  display: inline-block;
  padding: 2px 7px;
  border-radius: 5px;
  background: #edf2ed;
  color: var(--forest);
  font-size: 12px;
  white-space: nowrap;
}

.report-card__status {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 119px;
  background: #f7edd9;
  color: #9f7b34;
  font-size: 11px;
  white-space: nowrap;
}

.report-card__status.is-handled {
  background: #e9f2eb;
  color: #5a8569;
}

.report-card__status.is-auto {
  background: #e7eef5;
  color: #3e6176;
}

.report-card__auto {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 8px;
  color: #5f6b63;
  font-size: 12px;
  line-height: 1.6;
}

.report-card__auto-tag {
  flex: 0 0 auto;
  padding: 2px 7px;
  border-radius: 5px;
  background: #f2eee4;
  color: #6b7469;
  font-weight: 600;
}

.report-card__auto-tag.is-block {
  background: #f8e3dd;
  color: #b04d36;
}

.report-card__auto-tag.is-review,
.report-card__auto-tag.is-error {
  background: #f7eedb;
  color: #94712f;
}

.report-card__auto-tag.is-pass {
  background: #eaf3ec;
  color: #527a5f;
}

.report-card__content {
  min-width: 0;
  flex: 1;
}

.report-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.report-card__head h3 {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 600;
}

.report-card__head > span {
  color: #7a7365;
  font-size: 12px;
}

.report-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 5px;
  color: #5f6b63;
  font-size: 12px;
}

.report-card__meta strong {
  color: var(--terracotta);
  font-weight: 500;
}

.report-card__content > p {
  margin-top: 11px;
  padding: 10px 12px;
  border-radius: 7px;
  background: #faf8f1;
  color: #7d877f;
  font-size: 12px;
  line-height: 1.7;
}

.report-card__result {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 10px;
  color: #5c856c;
  font-size: 12px;
}

.report-card__result svg {
  width: 13px;
}

.report-card__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
}

.report-action {
  display: inline-flex;
  height: 34px;
  align-items: center;
  gap: 4px;
  padding: 0 12px;
  border: 1px solid var(--forest);
  border-radius: 7px;
  background: transparent;
  color: var(--forest);
  font-size: 12px;
  cursor: pointer;
}

.report-action:hover {
  background: var(--forest);
  color: white;
}

.report-action.is-done {
  border-color: #ddd6c8;
  color: #677168;
  cursor: default;
}

.report-action svg {
  width: 13px;
}

.report-pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

.handle-dialog__report {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 19px;
  padding: 13px;
  border-radius: 10px;
  background: #f8f5ed;
}

.handle-dialog__report div {
  display: flex;
  flex-direction: column;
}

.handle-dialog__report strong {
  color: var(--ink);
  font-size: 14px;
}

.handle-dialog__report small {
  color: var(--muted);
  font-size: 12px;
}

.handle-dialog__auto {
  margin-bottom: 4px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f7f4eb;
  color: #5f6b63;
  font-size: 12px;
  line-height: 1.6;
}

.handle-dialog .field-label {
  margin-top: 16px;
  font-size: 13px;
}

.handle-dialog__credit {
  display: flex;
  align-items: center;
  gap: 11px;
}

.handle-dialog__credit span {
  color: #677168;
  font-size: 12px;
}

.handle-dialog__note {
  margin-top: 17px;
  color: #677168;
  font-size: 12px;
  line-height: 1.7;
}

.handle-btn {
  height: 38px;
  padding: 0 17px;
  border: 1px solid var(--forest);
  border-radius: 8px;
  background: var(--forest);
  color: white;
  font-size: 12px;
  cursor: pointer;
}

.handle-btn--ghost {
  background: transparent;
  color: var(--forest);
}

@media (max-width: 768px) {
  .report-stats {
    flex-wrap: wrap;
    gap: 18px;
    padding: 16px;
  }
  .report-stats > p {
    width: 100%;
    margin-left: 0;
  }
  .report-card {
    display: block;
    padding: 16px;
  }
  .report-card__left {
    width: auto;
    flex-direction: row;
    margin-bottom: 10px;
  }
  .report-card__actions {
    margin-top: 14px;
  }
}
</style>
