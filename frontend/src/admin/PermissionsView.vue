<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Lock, UserFilled, View, Download, RefreshRight, Check, Warning } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { adminApi } from '@/api/admin'
import { formatDate } from '@/utils/format'

const loading = ref(true)
const logs = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)

const roles = [
  {
    name: '超级管理员',
    key: 'ADMIN',
    color: 'root',
    desc: '拥有系统全部权限，可管理用户、内容、路线、商家、结算与配置。',
    count: '1 人',
    permissions: ['全部模块', '账号与权限', '算法配置', '审计日志']
  },
  {
    name: '运营专员',
    key: 'OPERATOR',
    color: 'ops',
    desc: '负责日常城市运营，可管理路线、商家、优惠券、组队与算法参数。',
    count: '1 人',
    permissions: ['用户查看', '路线与商家', '组队干预', '算法配置']
  },
  {
    name: '内容审核员',
    key: 'AUDITOR',
    color: 'audit',
    desc: '聚焦社区内容安全，可审核动态、处理举报与查看组队风险。',
    count: '1 人',
    permissions: ['内容审核', '举报处理', '组队查看', '审计查看']
  }
]

const permissionMatrix = [
  { module: '数据大屏', admin: true, operator: true, auditor: true },
  { module: '用户管理', admin: true, operator: 'read', auditor: false },
  { module: '内容审核 / 举报', admin: true, operator: true, auditor: true },
  { module: '官方路线库', admin: true, operator: true, auditor: false },
  { module: '组队监控', admin: true, operator: true, auditor: 'read' },
  { module: '商家 / 券模板', admin: true, operator: true, auditor: false },
  { module: '结算对账', admin: true, operator: true, auditor: false },
  { module: '算法配置', admin: true, operator: true, auditor: false },
  { module: '权限与审计', admin: true, operator: 'read', auditor: 'read' }
]

async function loadLogs() {
  loading.value = true
  try {
    const data = await adminApi.getAuditLogs({ page: page.value, size: size.value })
    logs.value = data.records || []
    total.value = data.total || 0
  } catch (error) {
    ElMessage.error(error.message || '审计日志加载失败')
  } finally {
    loading.value = false
  }
}

onMounted(loadLogs)
</script>

<template>
  <div class="admin-permissions">
    <AdminPageHeader eyebrow="Role & audit" title="权限与审计" description="基于 RBAC 的后台权限划分，以及每一次敏感操作的完整记录。">
      <button class="perm-btn perm-btn--ghost" @click="loadLogs"><RefreshRight /> 刷新日志</button>
    </AdminPageHeader>

    <section class="role-intro">
      <div class="role-intro__icon"><Lock /></div>
      <div><strong>RBAC · Role-Based Access Control</strong><p>菜单显示与接口权限同时受角色控制。前端菜单隐藏不构成安全边界，真实权限由后端 JWT 与角色校验兜底。</p></div>
      <span>3 ROLES · 9 MODULES</span>
    </section>

    <div class="role-grid">
      <article v-for="role in roles" :key="role.key" class="role-card" :class="`role-card--${role.color}`">
        <div class="role-card__top">
          <span class="role-card__icon"><UserFilled /></span>
          <span class="role-card__count">{{ role.count }}</span>
        </div>
        <span class="role-card__label">{{ role.key }}</span>
        <h3>{{ role.name }}</h3>
        <p>{{ role.desc }}</p>
        <div class="role-card__permissions">
          <span v-for="permission in role.permissions" :key="permission"><Check />{{ permission }}</span>
        </div>
      </article>
    </div>

    <div class="permissions-layout">
      <section class="matrix-card">
        <div class="matrix-card__head">
          <div><span>权限矩阵</span><small>MODULE ACCESS MATRIX</small></div>
          <div class="matrix-legend"><span><i class="is-full"></i>可操作</span><span><i class="is-read"></i>只读</span><span><i></i>无权限</span></div>
        </div>
        <table class="permission-table">
          <thead><tr><th>功能模块</th><th>超级管理员</th><th>运营专员</th><th>内容审核员</th></tr></thead>
          <tbody>
            <tr v-for="item in permissionMatrix" :key="item.module">
              <td>{{ item.module }}</td>
              <td><span class="matrix-mark" :class="item.admin === true ? 'is-full' : item.admin === 'read' ? 'is-read' : ''"><Check v-if="item.admin" /></span></td>
              <td><span class="matrix-mark" :class="item.operator === true ? 'is-full' : item.operator === 'read' ? 'is-read' : ''"><Check v-if="item.operator" /></span></td>
              <td><span class="matrix-mark" :class="item.auditor === true ? 'is-full' : item.auditor === 'read' ? 'is-read' : ''"><Check v-if="item.auditor" /></span></td>
            </tr>
          </tbody>
        </table>
      </section>

      <aside class="role-note">
        <div class="role-note__head"><Warning /><span>安全说明</span></div>
        <h3>权限的三层防线</h3>
        <div class="role-note__item"><span>01</span><div><strong>前端菜单</strong><p>根据登录角色过滤导航入口，减少误操作。</p></div></div>
        <div class="role-note__item"><span>02</span><div><strong>路由守卫</strong><p>拦截无权限的页面直达，未登录跳转后台登录。</p></div></div>
        <div class="role-note__item"><span>03</span><div><strong>接口鉴权</strong><p>后端按 JWT 角色校验接口权限，是最终安全边界。</p></div></div>
        <button class="role-note__button">查看接口权限清单 →</button>
      </aside>
    </div>

    <section class="audit-card">
      <div class="audit-head">
        <div><span>操作审计日志</span><small>AUDIT TRAIL · {{ total }} RECORDS</small></div>
        <button class="perm-btn perm-btn--ghost"><Download /> 导出日志</button>
      </div>
      <el-table v-loading="loading" :data="logs" row-key="id">
        <el-table-column label="操作人" width="140">
          <template #default="{ row }">
            <div class="audit-operator"><span>{{ row.operator.slice(0, 1).toUpperCase() }}</span><div><strong>{{ row.operator }}</strong><small>{{ row.role }}</small></div></div>
          </template>
        </el-table-column>
        <el-table-column prop="action" label="操作内容" min-width="250" />
        <el-table-column prop="module" label="所属模块" width="120" />
        <el-table-column prop="ip" label="来源 IP" width="110" />
        <el-table-column label="操作时间" width="160">
          <template #default="{ row }">{{ formatDate(row.createdAt, true) }}</template>
        </el-table-column>
        <template #empty><EmptyState title="暂无审计记录" description="敏感操作产生后会在这里留下轨迹。" compact /></template>
      </el-table>
      <div class="audit-pagination">
        <el-pagination background layout="prev, pager, next" :total="total" :page-size="size" :current-page="page" @current-change="(value) => { page = value; loadLogs() }" />
      </div>
    </section>
  </div>
</template>

<style scoped>
.perm-btn {
  display: inline-flex;
  height: 41px;
  align-items: center;
  gap: 5px;
  padding: 0 16px;
  border: 1px solid var(--forest);
  border-radius: 10px;
  background: var(--forest);
  color: #fffdf7;
  font-size: 15px;
  cursor: pointer;
}

.perm-btn svg {
  width: 14px;
}

.perm-btn--ghost {
  border-color: #ddd6c8;
  background: #fffdf7;
  color: var(--forest);
}

.role-intro {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
  padding: 18px 22px;
  border-radius: 14px;
  background: #183d30;
  color: #fffdf7;
}

.role-intro__icon {
  display: grid;
  width: 46px;
  height: 46px;
  place-items: center;
  border: 1px solid rgba(247, 243, 232, 0.2);
  border-radius: 50%;
  color: #d4b473;
}

.role-intro__icon svg {
  width: 20px;
}

.role-intro div:nth-child(2) {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.role-intro strong {
  font-size: 15px;
}

.role-intro p {
  margin-top: 2px;
  color: rgba(247, 243, 232, 0.7);
  font-size: 14px;
  line-height: 1.7;
}

.role-intro > span {
  color: rgba(247, 243, 232, 0.52);
  font-size: 13px;
  letter-spacing: 0.12em;
}

.role-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 17px;
}

.role-card {
  padding: 23px;
  border: 1px solid #e2dccf;
  border-top: 3px solid var(--role-color);
  border-radius: 14px;
  background: #fffdf7;
}

.role-card--root {
  --role-color: #1f4e3d;
  --role-soft: #e9f0ea;
}

.role-card--ops {
  --role-color: #8f682c;
  --role-soft: #f4ebd8;
}

.role-card--audit {
  --role-color: #b9613e;
  --role-soft: #f8e6df;
}

.role-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.role-card__icon {
  display: grid;
  width: 41px;
  height: 41px;
  place-items: center;
  border-radius: 50%;
  background: var(--role-soft);
  color: var(--role-color);
}

.role-card__icon svg {
  width: 18px;
}

.role-card__count {
  color: #7a7365;
  font-size: 14px;
}

.role-card__label {
  display: block;
  margin-top: 16px;
  color: var(--role-color);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.14em;
}

.role-card h3 {
  margin-top: 4px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 600;
}

.role-card > p {
  min-height: 58px;
  margin-top: 5px;
  color: #5f6b63;
  font-size: 14px;
  line-height: 1.8;
}

.role-card__permissions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 14px;
}

.role-card__permissions span {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 4px 7px;
  border-radius: 5px;
  background: #f7f4eb;
  color: #7c877f;
  font-size: 14px;
}

.role-card__permissions svg {
  width: 10px;
  color: var(--role-color);
}

.permissions-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(260px, 0.65fr);
  gap: 16px;
  margin-bottom: 17px;
}

.matrix-card,
.role-note,
.audit-card {
  overflow: hidden;
  border: 1px solid #e2dccf;
  border-radius: 16px;
  background: #fffdf7;
}

.matrix-card__head,
.audit-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 19px 22px;
  border-bottom: 1px solid #eee8dc;
}

.matrix-card__head > div:first-child,
.audit-head > div:first-child {
  display: flex;
  flex-direction: column;
}

.matrix-card__head span,
.audit-head span {
  color: var(--forest-deep);
  font-size: 16px;
  font-weight: 600;
}

.matrix-card__head small,
.audit-head small {
  margin-top: 2px;
  color: #857d6e;
  font-size: 13px;
  letter-spacing: 0.1em;
}

.matrix-legend {
  display: flex;
  gap: 13px;
}

.matrix-legend span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #5f6b63 !important;
  font-size: 14px !important;
  font-weight: 400 !important;
}

.matrix-legend i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #eee9df;
}

.matrix-legend i.is-full {
  background: #3f7659;
}

.matrix-legend i.is-read {
  background: #d3b475;
}

.permission-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.permission-table th {
  padding: 12px 20px;
  color: #5f6b63;
  font-size: 14px;
  font-weight: 500;
  text-align: center;
  background: #faf8f1;
}

.permission-table th:first-child,
.permission-table td:first-child {
  text-align: left;
}

.permission-table td {
  padding: 11px 20px;
  border-top: 1px solid #f0ece2;
  color: var(--ink-soft);
  text-align: center;
}

.matrix-mark {
  display: inline-grid;
  width: 19px;
  height: 19px;
  place-items: center;
  border-radius: 50%;
  background: #f2eee4;
  color: #b0a898;
}

.matrix-mark.is-full {
  background: #e5f0e8;
  color: #3f7659;
}

.matrix-mark.is-read {
  background: #f7eedb;
  color: #a27c36;
}

.matrix-mark svg {
  width: 11px;
}

.role-note {
  padding: 23px;
}

.role-note__head {
  display: flex;
  align-items: center;
  gap: 5px;
  color: var(--terracotta);
  font-size: 14px;
  font-weight: 600;
}

.role-note__head svg {
  width: 16px;
}

.role-note h3 {
  margin-top: 10px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 23px;
  font-weight: 600;
}

.role-note__item {
  display: flex;
  gap: 10px;
  margin-top: 16px;
  padding-top: 13px;
  border-top: 1px dashed #e5dfd1;
}

.role-note__item > span {
  color: #8f682c;
  font-family: var(--font-display);
  font-size: 16px;
  font-style: italic;
}

.role-note__item div {
  display: flex;
  flex-direction: column;
}

.role-note__item strong {
  color: var(--ink-soft);
  font-size: 14px;
}

.role-note__item p {
  margin-top: 2px;
  color: #677168;
  font-size: 14px;
  line-height: 1.7;
}

.role-note__button {
  width: 100%;
  margin-top: 19px;
  padding: 10px;
  border: 1px solid #ddd6c8;
  border-radius: 8px;
  background: transparent;
  color: var(--forest);
  font-size: 14px;
  cursor: pointer;
}

.audit-card :deep(.el-table) {
  --el-table-header-bg-color: #faf8f1;
  --el-table-border-color: #eee8dc;
  font-size: 15px;
}

.audit-card :deep(.el-table th.el-table__cell) {
  color: #5a685e;
  font-size: 14px;
}

.audit-operator {
  display: flex;
  align-items: center;
  gap: 7px;
}

.audit-operator > span {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 16px;
}

.audit-operator div {
  display: flex;
  flex-direction: column;
}

.audit-operator strong {
  color: var(--ink);
  font-size: 14px;
}

.audit-operator small {
  color: #677168;
  font-size: 13px;
}

.audit-pagination {
  display: flex;
  justify-content: flex-end;
  padding: 14px 19px;
  border-top: 1px solid #eee8dc;
}

@media (max-width: 1000px) {
  .permissions-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .role-grid {
    grid-template-columns: 1fr;
  }
  .role-card > p {
    min-height: 0;
  }
  .role-intro > span {
    display: none;
  }
  .matrix-card {
    overflow-x: auto;
  }
  .permission-table {
    min-width: 564px;
  }
}
</style>
