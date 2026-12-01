<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, View, Warning, CircleClose, RefreshRight } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { adminApi } from '@/api/admin'
import { formatDate, statusText } from '@/utils/format'

const loading = ref(true)
const teams = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const filters = reactive({ keyword: '', status: '' })
const dialogOpen = ref(false)
const selectedTeam = ref(null)
const submitting = ref(false)
const form = reactive({ action: 'WARN', reason: '' })

const statusOptions = [
  { value: 'RECRUITING', label: '招募中' },
  { value: 'ONGOING', label: '进行中' },
  { value: 'FINISHED', label: '已结束' },
  { value: 'DISSOLVED', label: '已解散' }
]

async function loadTeams() {
  loading.value = true
  try {
    const data = await adminApi.getTeams({
      keyword: filters.keyword || undefined,
      status: filters.status || undefined,
      page: page.value,
      size: size.value
    })
    teams.value = data.records || []
    total.value = data.total || 0
  } catch (error) {
    ElMessage.error(error.message || '组队监控加载失败')
  } finally {
    loading.value = false
  }
}

function search() {
  page.value = 1
  loadTeams()
}

function openIntervene(team, action = 'WARN') {
  selectedTeam.value = team
  form.action = action
  form.reason = ''
  dialogOpen.value = true
}

async function submitIntervene() {
  if (!form.reason.trim()) {
    ElMessage.warning('请填写干预原因')
    return
  }
  submitting.value = true
  try {
    await adminApi.interveneTeam(selectedTeam.value.id, { ...form })
    selectedTeam.value.status = form.action === 'DISSOLVE' ? 'DISSOLVED' : selectedTeam.value.status
    dialogOpen.value = false
    ElMessage.success(form.action === 'DISSOLVE' ? '队伍已强制解散' : '干预记录已提交')
    loadTeams()
  } catch (error) {
    ElMessage.error(error.message || '操作失败')
  } finally {
    submitting.value = false
  }
}

onMounted(loadTeams)
</script>

<template>
  <div class="admin-teams">
    <AdminPageHeader eyebrow="Team operations" title="组队监控" description="关注正在发生的同行，及时处置异常集合与违规行为。">
      <button class="team-refresh" @click="loadTeams"><RefreshRight /> 刷新</button>
    </AdminPageHeader>

    <div class="team-summary">
      <div><span class="team-summary__icon"><Warning /></span><div><strong>{{ teams.filter((team) => team.risk === 'HIGH').length }}</strong><small>高风险队伍</small></div></div>
      <div><span class="team-summary__icon is-green"><View /></span><div><strong>{{ teams.filter((team) => team.status === 'ONGOING').length }}</strong><small>进行中队伍</small></div></div>
      <div><span class="team-summary__icon is-gold"><CircleClose /></span><div><strong>24h</strong><small>响应时效目标</small></div></div>
      <p>出现强行拼队、异常高频解散、举报聚集等情况时，可介入记录或强制解散并退还契约金。</p>
    </div>

    <section class="admin-card">
      <div class="team-filter">
        <div class="team-search"><Search /><input v-model="filters.keyword" placeholder="搜索队伍或队长" @keydown.enter="search" /></div>
        <el-select v-model="filters.status" placeholder="队伍状态" clearable @change="search">
          <el-option v-for="option in statusOptions" :key="option.value" :label="option.label" :value="option.value" />
        </el-select>
        <button class="team-btn" @click="search">查询</button>
        <button class="team-btn team-btn--text" @click="filters.keyword = ''; filters.status = ''; search()">重置</button>
      </div>

      <el-table v-loading="loading" :data="teams" row-key="id">
        <el-table-column label="队伍" min-width="230">
          <template #default="{ row }">
            <div class="team-cell">
              <div class="team-cell__avatar">{{ row.title.slice(0, 1) }}</div>
              <div><strong>{{ row.title }}</strong><span>{{ row.routeTitle }}</span></div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="leaderName" label="队长" width="90" />
        <el-table-column prop="city" label="城市" width="75" />
        <el-table-column label="人数" width="75">
          <template #default="{ row }">{{ row.currentMembers }}/{{ row.maxMembers }}</template>
        </el-table-column>
        <el-table-column label="集合时间" width="135">
          <template #default="{ row }">{{ formatDate(row.startTime, true) }}</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <span class="team-status" :class="`is-${row.status.toLowerCase()}`">{{ statusText(row.status) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="风险" width="80">
          <template #default="{ row }">
            <span class="risk-level" :class="row.risk === 'HIGH' ? 'is-high' : 'is-normal'">{{ row.risk === 'HIGH' ? '高风险' : '正常' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="190" fixed="right">
          <template #default="{ row }">
            <div class="team-actions">
              <button @click="openIntervene(row, 'WARN')"><Warning /> 干预</button>
              <button v-if="!['DISSOLVED', 'FINISHED'].includes(row.status)" class="is-danger" @click="openIntervene(row, 'DISSOLVE')"><CircleClose /> 强制解散</button>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <EmptyState title="没有匹配的队伍" description="调整筛选条件后再试。" compact />
        </template>
      </el-table>
      <div class="team-pagination">
        <el-pagination background layout="prev, pager, next" :total="total" :page-size="size" :current-page="page" @current-change="(value) => { page = value; loadTeams() }" />
      </div>
    </section>

    <el-dialog v-model="dialogOpen" :title="form.action === 'DISSOLVE' ? '强制解散队伍' : '干预队伍'" width="450px">
      <div v-if="selectedTeam" class="intervene-dialog">
        <div class="intervene-dialog__team">
          <div class="team-cell__avatar">{{ selectedTeam.title.slice(0, 1) }}</div>
          <div><strong>{{ selectedTeam.title }}</strong><small>{{ selectedTeam.leaderName }} · {{ selectedTeam.city }} · {{ statusText(selectedTeam.status) }}</small></div>
          <span class="risk-level" :class="selectedTeam.risk === 'HIGH' ? 'is-high' : 'is-normal'">{{ selectedTeam.risk === 'HIGH' ? '高风险' : '正常' }}</span>
        </div>
        <label class="field-label">干预方式</label>
        <el-radio-group v-model="form.action">
          <el-radio label="WARN">记录干预</el-radio>
          <el-radio label="DISSOLVE">强制解散</el-radio>
        </el-radio-group>
        <label class="field-label">原因说明</label>
        <el-input v-model="form.reason" type="textarea" :rows="3" maxlength="150" show-word-limit placeholder="请说明触发干预的具体情况" />
        <p v-if="form.action === 'DISSOLVE'" class="intervene-dialog__warning">解散后队长契约金将全额退回，所有成员会收到站内信通知。</p>
      </div>
      <template #footer>
        <button class="team-btn team-btn--ghost" @click="dialogOpen = false">取消</button>
        <button class="team-btn team-btn--danger" :disabled="submitting" @click="submitIntervene">{{ submitting ? '提交中…' : '确认提交' }}</button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.team-refresh {
  display: inline-flex;
  height: 34px;
  align-items: center;
  gap: 4px;
  padding: 0 12px;
  border: 1px solid #ddd6c8;
  border-radius: 8px;
  background: #fffdf7;
  color: var(--forest);
  font-size: 9px;
  cursor: pointer;
}

.team-refresh svg {
  width: 12px;
}

.team-summary {
  display: flex;
  align-items: center;
  gap: 30px;
  margin-bottom: 13px;
  padding: 15px 19px;
  border: 1px solid #e2dccf;
  border-radius: 12px;
  background: #fffdf7;
}

.team-summary > div {
  display: flex;
  align-items: center;
  gap: 8px;
}

.team-summary__icon {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
  background: #f8e3dd;
  color: var(--terracotta);
}

.team-summary__icon.is-green {
  background: #eaf3ec;
  color: #527a5f;
}

.team-summary__icon.is-gold {
  background: #f4ebd6;
  color: #a27c36;
}

.team-summary__icon svg {
  width: 14px;
}

.team-summary div div {
  display: flex;
  flex-direction: column;
}

.team-summary strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 22px;
  font-weight: 500;
  line-height: 1.1;
}

.team-summary small {
  color: #9aa39c;
  font-size: 7px;
}

.team-summary > p {
  max-width: 420px;
  margin-left: auto;
  color: #a39c90;
  font-size: 7px;
  line-height: 1.7;
}

.admin-card {
  overflow: hidden;
  border: 1px solid #e2dccf;
  border-radius: 13px;
  background: #fffdf7;
}

.team-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 13px 16px;
  border-bottom: 1px solid #eee8dc;
}

.team-search {
  display: flex;
  width: 220px;
  height: 34px;
  align-items: center;
  gap: 5px;
  padding: 0 10px;
  border: 1px solid #ddd6c8;
  border-radius: 8px;
}

.team-search svg {
  width: 12px;
  color: #9aa39c;
}

.team-search input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: 9px;
}

.team-filter :deep(.el-select) {
  width: 120px;
}

.team-filter :deep(.el-select__wrapper) {
  min-height: 34px;
  border-radius: 8px;
  font-size: 9px;
}

.team-btn {
  height: 34px;
  padding: 0 13px;
  border: 1px solid var(--forest);
  border-radius: 8px;
  background: var(--forest);
  color: #fffdf7;
  font-size: 9px;
  cursor: pointer;
}

.team-btn--text {
  border: 0;
  background: transparent;
  color: #9aa39c;
}

.team-btn--ghost {
  border-color: #ddd6c8;
  background: #fffdf7;
  color: var(--forest);
}

.team-btn--danger {
  border-color: var(--terracotta);
  background: var(--terracotta);
}

.admin-card :deep(.el-table) {
  --el-table-header-bg-color: #faf8f1;
  --el-table-border-color: #eee8dc;
  font-size: 9px;
}

.admin-card :deep(.el-table th.el-table__cell) {
  color: #8d978e;
  font-size: 8px;
}

.team-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.team-cell__avatar {
  display: grid;
  width: 31px;
  height: 31px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 8px;
  background: var(--forest-soft);
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 12px;
}

.team-cell div:last-child {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.team-cell strong {
  overflow: hidden;
  color: var(--ink);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.team-cell span {
  overflow: hidden;
  color: #9aa39c;
  font-size: 7px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.team-status {
  padding: 2px 7px;
  border-radius: 99px;
  background: #eaf3ec;
  color: #527a5f;
  font-size: 7px;
}

.team-status.is-finished {
  background: #f2eee4;
  color: #948d80;
}

.team-status.is-recruiting {
  background: #f7eedb;
  color: #a27c36;
}

.team-status.is-dissolved {
  background: #f8e3dd;
  color: var(--danger);
}

.risk-level {
  padding: 2px 7px;
  border-radius: 99px;
  font-size: 7px;
}

.risk-level.is-normal {
  background: #f2eee4;
  color: #948d80;
}

.risk-level.is-high {
  background: #f8e3dd;
  color: var(--danger);
}

.team-actions {
  display: flex;
  gap: 7px;
}

.team-actions button {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--forest);
  font-size: 8px;
  cursor: pointer;
}

.team-actions button.is-danger {
  color: var(--terracotta);
}

.team-actions svg {
  width: 10px;
}

.team-pagination {
  display: flex;
  justify-content: flex-end;
  padding: 12px 16px;
  border-top: 1px solid #eee8dc;
}

.intervene-dialog__team {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  padding: 10px;
  border-radius: 8px;
  background: #faf8f1;
}

.intervene-dialog__team div:nth-child(2) {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.intervene-dialog__team strong {
  color: var(--ink);
  font-size: 10px;
}

.intervene-dialog__team small {
  color: #9aa39c;
  font-size: 7px;
}

.intervene-dialog .field-label {
  margin-top: 13px;
  font-size: 9px;
}

.intervene-dialog__warning {
  margin-top: 11px;
  padding: 9px;
  border-radius: 6px;
  background: #f8e3dd;
  color: #9a5640;
  font-size: 7px;
  line-height: 1.7;
}

@media (max-width: 768px) {
  .team-summary {
    flex-wrap: wrap;
    gap: 15px;
    padding: 13px;
  }
  .team-summary > p {
    width: 100%;
    margin-left: 0;
  }
  .team-search {
    width: 100%;
  }
}
</style>
