<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, View, Lock, Unlock, EditPen, RefreshRight } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import SmartImage from '@/components/SmartImage.vue'
import EmptyState from '@/components/EmptyState.vue'
import { adminApi } from '@/api/admin'
import { formatDate, statusText } from '@/utils/format'

const loading = ref(true)
const users = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const filters = reactive({ keyword: '', role: '', status: '' })

const creditOpen = ref(false)
const selectedUser = ref(null)
const creditForm = reactive({ delta: 5, reason: '' })
const creditSubmitting = ref(false)
const drawerOpen = ref(false)

async function loadUsers() {
  loading.value = true
  try {
    const data = await adminApi.getUsers({
      keyword: filters.keyword || undefined,
      role: filters.role || undefined,
      status: filters.status || undefined,
      page: page.value,
      size: size.value
    })
    users.value = data.records || []
    total.value = data.total || 0
  } catch (error) {
    ElMessage.error(error.message || '用户列表加载失败')
  } finally {
    loading.value = false
  }
}

function search() {
  page.value = 1
  loadUsers()
}

function reset() {
  Object.assign(filters, { keyword: '', role: '', status: '' })
  page.value = 1
  loadUsers()
}

async function toggleStatus(user) {
  const next = user.status === 'BANNED' ? 'ACTIVE' : 'BANNED'
  try {
    await ElMessageBox.confirm(
      next === 'BANNED' ? `封禁后「${user.nickname}」将无法登录和参与互动，确认执行？` : `确认解除「${user.nickname}」的封禁？`,
      next === 'BANNED' ? '封禁用户' : '解封用户',
      { confirmButtonText: next === 'BANNED' ? '确认封禁' : '确认解封', cancelButtonText: '取消', type: 'warning' }
    )
    await adminApi.updateUserStatus(user.id, next)
    user.status = next
    ElMessage.success(next === 'BANNED' ? '用户已封禁' : '用户已解封')
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}

function openCredit(user) {
  selectedUser.value = user
  creditForm.delta = 5
  creditForm.reason = ''
  creditOpen.value = true
}

async function submitCredit() {
  if (!creditForm.reason.trim()) {
    ElMessage.warning('请填写干预原因，操作会写入审计日志')
    return
  }
  creditSubmitting.value = true
  try {
    await adminApi.interveneCredit(selectedUser.value.id, Number(creditForm.delta), creditForm.reason)
    selectedUser.value.credit = Math.max(0, Number(selectedUser.value.credit) + Number(creditForm.delta))
    creditOpen.value = false
    ElMessage.success('信用分已调整')
  } catch (error) {
    ElMessage.error(error.message || '信用分调整失败')
  } finally {
    creditSubmitting.value = false
  }
}

function viewUser(user) {
  selectedUser.value = user
  drawerOpen.value = true
}

const roleText = { USER: '普通用户', LEADER: '领队', OPERATOR: '运营', AUDITOR: '审核', ADMIN: '管理员' }

onMounted(loadUsers)
</script>

<template>
  <div class="admin-users">
    <AdminPageHeader eyebrow="User operations" title="用户管理" description="检索用户、处理封禁与信用分干预。所有敏感操作都会记录审计日志。">
      <button class="admin-btn admin-btn--ghost" @click="loadUsers"><RefreshRight /> 刷新</button>
    </AdminPageHeader>

    <section class="admin-filter-card">
      <div class="admin-search">
        <Search />
        <input v-model="filters.keyword" placeholder="搜索昵称或手机号" @keydown.enter="search" />
      </div>
      <el-select v-model="filters.role" placeholder="用户角色" clearable @change="search">
        <el-option label="普通用户" value="USER" />
        <el-option label="领队" value="LEADER" />
      </el-select>
      <el-select v-model="filters.status" placeholder="账号状态" clearable @change="search">
        <el-option label="正常" value="ACTIVE" />
        <el-option label="已禁言" value="MUTED" />
        <el-option label="已冻结" value="FROZEN" />
        <el-option label="已封禁" value="BANNED" />
      </el-select>
      <button class="admin-btn" @click="search">查询</button>
      <button class="admin-btn admin-btn--text" @click="reset">重置</button>
    </section>

    <section class="admin-table-card">
      <div class="admin-table-head"><span>用户列表</span><small>共 {{ total }} 位用户</small></div>
      <el-table v-loading="loading" :data="users" row-key="id" style="width: 100%">
        <el-table-column label="用户" min-width="180">
          <template #default="{ row }">
            <div class="user-cell">
              <SmartImage :src="row.avatar" :alt="row.nickname" :seed="row.nickname" type="avatar" class="user-cell__avatar" />
              <div><strong>{{ row.nickname }}</strong><span>ID {{ row.id }} · {{ row.city }}</span></div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="手机号" min-width="120" />
        <el-table-column label="角色" width="120">
          <template #default="{ row }">
            <span class="role-chip" :class="`is-${row.role.toLowerCase()}`">{{ roleText[row.role] || row.role }}</span>
          </template>
        </el-table-column>
        <el-table-column label="信用分" width="100">
          <template #default="{ row }">
            <span class="credit-number" :class="{ 'is-low': row.credit < 80 }">{{ row.credit }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="level" label="等级" width="80" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span class="status-chip" :class="`is-${row.status.toLowerCase()}`">{{ statusText(row.status, 'user') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="加入时间" width="120">
          <template #default="{ row }">{{ formatDate(row.joinedAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="225" fixed="right">
          <template #default="{ row }">
            <div class="table-actions">
              <button @click="viewUser(row)"><View /> 查看</button>
              <button @click="openCredit(row)"><EditPen /> 信用</button>
              <button :class="{ 'is-danger': row.status !== 'BANNED' }" @click="toggleStatus(row)">
                <Lock v-if="row.status !== 'BANNED'" /><Unlock v-else />
                {{ row.status === 'BANNED' ? '解封' : '封禁' }}
              </button>
            </div>
          </template>
        </el-table-column>
        <template #empty>
          <EmptyState title="没有找到用户" description="调整筛选条件后再试试。" compact />
        </template>
      </el-table>
      <div class="admin-pagination">
        <el-pagination
          background
          layout="prev, pager, next"
          :total="total"
          :page-size="size"
          :current-page="page"
          @current-change="(value) => { page = value; loadUsers() }"
        />
      </div>
    </section>

    <el-dialog v-model="creditOpen" title="信用分干预" width="440px">
      <div v-if="selectedUser" class="credit-dialog">
        <div class="credit-dialog__user">
          <SmartImage :src="selectedUser.avatar" :alt="selectedUser.nickname" :seed="selectedUser.nickname" type="avatar" class="credit-dialog__avatar" />
          <div><strong>{{ selectedUser.nickname }}</strong><span>当前信用分 {{ selectedUser.credit }}</span></div>
        </div>
        <label class="field-label">调整分值（正数加分，负数扣分）</label>
        <el-input-number v-model="creditForm.delta" :min="-50" :max="50" style="width: 100%" />
        <label class="field-label">干预原因</label>
        <el-input v-model="creditForm.reason" type="textarea" :rows="3" maxlength="100" show-word-limit placeholder="请填写具体原因，将写入信用流水与审计日志" />
        <div class="credit-dialog__after">调整后预计：<strong>{{ Math.max(0, Number(selectedUser.credit) + Number(creditForm.delta)) }}</strong> 分</div>
      </div>
      <template #footer>
        <button class="admin-btn admin-btn--ghost" @click="creditOpen = false">取消</button>
        <button class="admin-btn admin-btn--primary" :disabled="creditSubmitting" @click="submitCredit">{{ creditSubmitting ? '提交中…' : '确认调整' }}</button>
      </template>
    </el-dialog>

    <el-drawer v-model="drawerOpen" title="用户详情" size="440px">
      <div v-if="selectedUser" class="user-drawer">
        <div class="user-drawer__head">
          <SmartImage :src="selectedUser.avatar" :alt="selectedUser.nickname" :seed="selectedUser.nickname" type="avatar" class="user-drawer__avatar" />
          <h2>{{ selectedUser.nickname }}</h2>
          <span>{{ selectedUser.city }} · {{ roleText[selectedUser.role] }}</span>
        </div>
        <div class="user-drawer__grid">
          <div><span>用户 ID</span><strong>{{ selectedUser.id }}</strong></div>
          <div><span>手机号</span><strong>{{ selectedUser.phone }}</strong></div>
          <div><span>信用分</span><strong>{{ selectedUser.credit }}</strong></div>
          <div><span>等级</span><strong>{{ selectedUser.level }}</strong></div>
          <div><span>发布动态</span><strong>{{ selectedUser.posts }}</strong></div>
          <div><span>参与组队</span><strong>{{ selectedUser.teams }}</strong></div>
          <div><span>注册时间</span><strong>{{ formatDate(selectedUser.joinedAt) }}</strong></div>
          <div><span>账号状态</span><strong>{{ statusText(selectedUser.status, 'user') }}</strong></div>
        </div>
        <div class="user-drawer__note">用户敏感信息已脱敏展示。信用干预与封禁操作将进入后台审计日志。</div>
      </div>
    </el-drawer>
  </div>
</template>

<style scoped>
.admin-btn {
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

.admin-btn svg {
  width: 14px;
}

.admin-btn--ghost {
  border-color: #ddd6c8;
  background: #fffdf7;
  color: var(--forest);
}

.admin-btn--text {
  padding: 0 5px;
  border: 0;
  background: transparent;
  color: var(--muted);
}

.admin-filter-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 11px;
  margin-bottom: 14px;
  padding: 17px 19px;
  border: 1px solid #e2dccf;
  border-radius: 14px;
  background: #fffdf7;
}

.admin-search {
  display: flex;
  width: 276px;
  height: 41px;
  align-items: center;
  gap: 7px;
  padding: 0 12px;
  border: 1px solid #ddd6c8;
  border-radius: 10px;
  background: #faf7ef;
}

.admin-search svg {
  width: 14px;
  color: #5a685e;
}

.admin-search input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  font-size: 13px;
}

.admin-filter-card :deep(.el-select) {
  width: 144px;
}

.admin-filter-card :deep(.el-select__wrapper) {
  min-height: 41px;
  border-radius: 10px;
  font-size: 13px;
}

.admin-table-card {
  overflow: hidden;
  border: 1px solid #e2dccf;
  border-radius: 16px;
  background: #fffdf7;
}

.admin-table-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 19px 22px;
  border-bottom: 1px solid #eee8dc;
}

.admin-table-head span {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 600;
}

.admin-table-head small {
  color: #677168;
  font-size: 12px;
}

.admin-table-card :deep(.el-table) {
  --el-table-header-bg-color: #faf8f1;
  --el-table-border-color: #eee8dc;
  font-size: 14px;
}

.admin-table-card :deep(.el-table th.el-table__cell) {
  padding: 12px 0;
  color: #5a685e;
  font-size: 12px;
  font-weight: 600;
}

.admin-table-card :deep(.el-table td.el-table__cell) {
  padding: 13px 0;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-cell__avatar {
  width: 38px;
  height: 38px;
  font-size: 16px;
}

.user-cell div {
  display: flex;
  flex-direction: column;
}

.user-cell strong {
  color: var(--ink);
  font-size: 13px;
}

.user-cell span {
  color: var(--muted);
  font-size: 12px;
}

.role-chip {
  padding: 2px 7px;
  border-radius: 6px;
  background: #eef2ee;
  color: #5f7d6a;
  font-size: 12px;
  white-space: nowrap;
}

.role-chip.is-leader {
  background: #f4ead5;
  color: #94712f;
}

.role-chip.is-admin,
.role-chip.is-operator,
.role-chip.is-auditor {
  background: #eee9f2;
  color: #77618a;
}

.credit-number {
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 600;
}

.credit-number.is-low {
  color: var(--danger);
}

.status-chip {
  padding: 2px 8px;
  border-radius: 119px;
  background: #edf4ed;
  color: #5b876a;
  font-size: 12px;
}

.status-chip.is-banned {
  background: #f8e3dd;
  color: var(--danger);
}

.status-chip.is-muted {
  background: #f7eedb;
  color: #a27c36;
}

.table-actions {
  display: flex;
  gap: 8px;
}

.table-actions button {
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

.table-actions button.is-danger {
  color: var(--terracotta);
}

.table-actions svg {
  width: 12px;
}

.admin-pagination {
  display: flex;
  justify-content: flex-end;
  padding: 16px 22px;
  border-top: 1px solid #eee8dc;
}

.credit-dialog__user {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-bottom: 19px;
  padding: 12px;
  border-radius: 11px;
  background: #f8f5ed;
}

.credit-dialog__avatar {
  width: 41px;
  height: 41px;
  font-size: 17px;
}

.credit-dialog__user div {
  display: flex;
  flex-direction: column;
}

.credit-dialog__user strong {
  color: var(--ink);
  font-size: 14px;
}

.credit-dialog__user span {
  color: var(--muted);
  font-size: 12px;
}

.credit-dialog .field-label {
  margin-top: 16px;
  font-size: 13px;
}

.credit-dialog__after {
  margin-top: 14px;
  padding: 11px 13px;
  border-radius: 10px;
  background: #f1f5ef;
  color: var(--muted);
  font-size: 12px;
}

.credit-dialog__after strong {
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 20px;
}

.user-drawer__head {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-bottom: 23px;
  border-bottom: 1px dashed #e5dfd1;
}

.user-drawer__avatar {
  width: 79px;
  height: 79px;
  font-size: 28px;
}

.user-drawer__head h2 {
  margin-top: 11px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 27px;
  font-weight: 600;
}

.user-drawer__head span {
  color: var(--muted);
  font-size: 12px;
}

.user-drawer__grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 11px;
  margin-top: 22px;
}

.user-drawer__grid div {
  display: flex;
  flex-direction: column;
  padding: 12px;
  border-radius: 10px;
  background: #faf8f1;
}

.user-drawer__grid span {
  color: #5f6b63;
  font-size: 12px;
}

.user-drawer__grid strong {
  margin-top: 2px;
  color: var(--ink);
  font-size: 14px;
}

.user-drawer__note {
  margin-top: 20px;
  padding: 13px;
  border-radius: 10px;
  background: #f5f1e7;
  color: #a39a8d;
  font-size: 12px;
  line-height: 1.7;
}

@media (max-width: 768px) {
  .admin-filter-card {
    gap: 8px;
    padding: 13px;
  }
  .admin-search {
    width: 100%;
  }
  .admin-filter-card :deep(.el-select) {
    flex: 1;
    width: auto;
  }
  .admin-table-card :deep(.el-table) {
    font-size: 13px;
  }
}
</style>
