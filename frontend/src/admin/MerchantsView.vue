<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Search, EditPen, RefreshRight, Shop, Location } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { adminApi } from '@/api/admin'

const loading = ref(true)
const merchants = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const keyword = ref('')
const dialogOpen = ref(false)
const editingId = ref(null)
const saving = ref(false)
const form = reactive({
  name: '',
  category: '咖啡茶饮',
  address: '',
  contact: '',
  phone: '',
  lat: '',
  lng: '',
  status: 'ACTIVE'
})

const categories = ['咖啡茶饮', '餐饮', '烘焙', '茶空间', '书店', '文创杂货']

async function loadMerchants() {
  loading.value = true
  try {
    const data = await adminApi.getMerchants({ keyword: keyword.value || undefined, page: page.value, size: size.value })
    merchants.value = data.records || []
    total.value = data.total || 0
  } catch (error) {
    ElMessage.error(error.message || '商家列表加载失败')
  } finally {
    loading.value = false
  }
}

function resetForm() {
  Object.assign(form, {
    name: '',
    category: '咖啡茶饮',
    address: '',
    contact: '',
    phone: '',
    lat: '',
    lng: '',
    status: 'ACTIVE'
  })
}

function openCreate() {
  editingId.value = null
  resetForm()
  dialogOpen.value = true
}

function openEdit(merchant) {
  editingId.value = merchant.id
  Object.assign(form, {
    name: merchant.name,
    category: merchant.category,
    address: merchant.address,
    contact: merchant.contact,
    phone: merchant.phone,
    lat: merchant.lat,
    lng: merchant.lng,
    status: merchant.status
  })
  dialogOpen.value = true
}

async function save() {
  if (!form.name || !form.address || !form.contact) {
    ElMessage.warning('请完整填写商家名称、地址与联系人')
    return
  }
  saving.value = true
  try {
    if (editingId.value) {
      await adminApi.updateMerchant(editingId.value, { ...form })
      ElMessage.success('商家信息已更新')
    } else {
      await adminApi.createMerchant({ ...form })
      ElMessage.success('商家已入库')
    }
    dialogOpen.value = false
    loadMerchants()
  } catch (error) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function toggleMerchant(merchant) {
  const next = merchant.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE'
  try {
    await adminApi.updateMerchant(merchant.id, { ...merchant, status: next })
    merchant.status = next
    ElMessage.success(next === 'ACTIVE' ? '商家已恢复合作' : '商家已暂停合作')
  } catch (error) {
    ElMessage.error(error.message || '操作失败')
  }
}

onMounted(loadMerchants)
</script>

<template>
  <div class="admin-merchants">
    <AdminPageHeader eyebrow="Merchant network" title="商家管理" description="维护合作商家信息、地理位置与券合作状态。">
      <button class="merchant-btn merchant-btn--ghost" @click="loadMerchants"><RefreshRight /> 刷新</button>
      <button class="merchant-btn" @click="openCreate"><Plus /> 新增商家</button>
    </AdminPageHeader>

    <div class="merchant-summary">
      <div class="merchant-summary__card"><span class="merchant-summary__icon"><Shop /></span><div><strong>{{ total }}</strong><small>合作商家</small></div></div>
      <div class="merchant-summary__card"><span class="merchant-summary__icon is-green"><Location /></span><div><strong>4</strong><small>覆盖打卡点</small></div></div>
      <div class="merchant-summary__card"><span class="merchant-summary__icon is-gold">¥</span><div><strong>1.28w</strong><small>本月券核销金额</small></div></div>
      <p>商家坐标会用于「附近券」计算，请使用 GCJ-02 坐标以保证定位准确。</p>
    </div>

    <div class="admin-card">
      <div class="merchant-toolbar">
        <div class="merchant-search"><Search /><input v-model="keyword" placeholder="搜索商家名称" @keydown.enter="page = 1; loadMerchants()" /></div>
        <button class="merchant-btn" @click="page = 1; loadMerchants()">查询</button>
        <button class="merchant-btn merchant-btn--text" @click="keyword = ''; page = 1; loadMerchants()">重置</button>
      </div>

      <el-table v-loading="loading" :data="merchants" row-key="id">
        <el-table-column label="商家" min-width="190">
          <template #default="{ row }">
            <div class="merchant-cell">
              <div class="merchant-cell__logo">{{ row.name.slice(0, 1) }}</div>
              <div><strong>{{ row.name }}</strong><span>{{ row.category }}</span></div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="address" label="地址" min-width="210" show-overflow-tooltip />
        <el-table-column label="联系人" width="110">
          <template #default="{ row }">{{ row.contact }}<br /><small class="merchant-phone">{{ row.phone }}</small></template>
        </el-table-column>
        <el-table-column label="坐标" width="140">
          <template #default="{ row }"><span class="merchant-coord">{{ row.lat }}, {{ row.lng }}</span></template>
        </el-table-column>
        <el-table-column label="券 / 核销" width="105">
          <template #default="{ row }">{{ row.coupons || 0 }} 张 / {{ row.redemptions || 0 }} 次</template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <span class="merchant-status" :class="{ 'is-paused': row.status !== 'ACTIVE' }">{{ row.status === 'ACTIVE' ? '合作中' : '已暂停' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="155" fixed="right">
          <template #default="{ row }">
            <div class="merchant-actions">
              <button @click="openEdit(row)"><EditPen /> 编辑</button>
              <button :class="{ 'is-danger': row.status === 'ACTIVE' }" @click="toggleMerchant(row)">{{ row.status === 'ACTIVE' ? '暂停' : '恢复' }}</button>
            </div>
          </template>
        </el-table-column>
        <template #empty><EmptyState title="暂无合作商家" description="点击新增商家开始建立合作网络。" compact /></template>
      </el-table>
      <div class="merchant-pagination">
        <el-pagination background layout="prev, pager, next" :total="total" :page-size="size" :current-page="page" @current-change="(value) => { page = value; loadMerchants() }" />
      </div>
    </div>

    <el-dialog v-model="dialogOpen" :title="editingId ? '编辑商家' : '新增商家'" width="540px">
      <div class="merchant-form">
        <div class="merchant-form__grid">
          <div><label class="field-label">商家名称</label><el-input v-model="form.name" placeholder="例如：禾野咖啡" /></div>
          <div><label class="field-label">品类</label><el-select v-model="form.category" style="width: 100%"><el-option v-for="category in categories" :key="category" :label="category" :value="category" /></el-select></div>
          <div class="span-2"><label class="field-label">详细地址</label><el-input v-model="form.address" placeholder="城市 + 区域 + 街道门牌" /></div>
          <div><label class="field-label">联系人</label><el-input v-model="form.contact" placeholder="姓名" /></div>
          <div><label class="field-label">联系电话</label><el-input v-model="form.phone" placeholder="手机号 / 座机" /></div>
          <div><label class="field-label">纬度 lat</label><el-input v-model="form.lat" placeholder="如 30.2615" /></div>
          <div><label class="field-label">经度 lng</label><el-input v-model="form.lng" placeholder="如 120.1471" /></div>
          <div><label class="field-label">合作状态</label><el-select v-model="form.status" style="width: 100%"><el-option label="合作中" value="ACTIVE" /><el-option label="已暂停" value="PAUSED" /></el-select></div>
        </div>
        <p class="merchant-form__note">保存后商家会出现在管理端商家库；券模板可在「券模板」中单独创建。</p>
      </div>
      <template #footer>
        <button class="merchant-btn merchant-btn--ghost" @click="dialogOpen = false">取消</button>
        <button class="merchant-btn" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存商家' }}</button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.merchant-btn {
  height: 41px;
  padding: 0 16px;
  border: 1px solid var(--forest);
  border-radius: 10px;
  background: var(--forest);
  color: #fffdf7;
  font-size: 13px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.merchant-btn svg {
  width: 14px;
}

.merchant-btn--ghost {
  border-color: #ddd6c8;
  background: #fffdf7;
  color: var(--forest);
}

.merchant-btn--text {
  border: 0;
  background: transparent;
  color: #5f6b63;
}

.merchant-summary {
  display: flex;
  align-items: center;
  gap: 30px;
  margin-bottom: 16px;
  padding: 18px 23px;
  border: 1px solid #e2dccf;
  border-radius: 14px;
  background: #fffdf7;
}

.merchant-summary__card {
  display: flex;
  align-items: center;
  gap: 10px;
}

.merchant-summary__icon {
  display: grid;
  width: 41px;
  height: 41px;
  place-items: center;
  border-radius: 50%;
  background: #f8e7df;
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 21px;
}

.merchant-summary__icon.is-green {
  background: #eaf3ec;
  color: #527a5f;
}

.merchant-summary__icon.is-gold {
  background: #f4ebd6;
  color: #a27c36;
}

.merchant-summary__icon svg {
  width: 18px;
}

.merchant-summary__card div {
  display: flex;
  flex-direction: column;
}

.merchant-summary strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 500;
  line-height: 1.1;
}

.merchant-summary small {
  color: #5f6b63;
  font-size: 12px;
}

.merchant-summary > p {
  max-width: 456px;
  margin-left: auto;
  color: #677168;
  font-size: 12px;
  line-height: 1.7;
}

.admin-card {
  overflow: hidden;
  border: 1px solid #e2dccf;
  border-radius: 16px;
  background: #fffdf7;
}

.merchant-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 19px;
  border-bottom: 1px solid #eee8dc;
}

.merchant-search {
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

.merchant-search svg {
  width: 14px;
  color: #5f6b63;
}

.merchant-search input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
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

.merchant-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.merchant-cell__logo {
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 17px;
}

.merchant-cell div:last-child {
  display: flex;
  flex-direction: column;
}

.merchant-cell strong {
  color: var(--ink);
  font-size: 13px;
}

.merchant-cell span {
  color: #5f6b63;
  font-size: 12px;
}

.merchant-phone {
  color: #677168;
  font-size: 12px;
}

.merchant-coord {
  color: #5f6b63;
  font-family: monospace;
  font-size: 12px;
}

.merchant-status {
  padding: 2px 8px;
  border-radius: 119px;
  background: #eaf3ec;
  color: #527a5f;
  font-size: 12px;
}

.merchant-status.is-paused {
  background: #f2eee4;
  color: #6b7469;
}

.merchant-actions {
  display: flex;
  gap: 8px;
}

.merchant-actions button {
  padding: 0;
  border: 0;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  background: transparent;
  color: var(--forest);
  font-size: 12px;
  cursor: pointer;
}

.merchant-actions button.is-danger {
  color: var(--terracotta);
}

.merchant-actions svg {
  width: 12px;
}

.merchant-pagination {
  display: flex;
  justify-content: flex-end;
  padding: 14px 19px;
  border-top: 1px solid #eee8dc;
}

.merchant-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 14px;
}

.merchant-form__grid .span-2 {
  grid-column: span 2;
}

.merchant-form__grid .field-label {
  margin-bottom: 5px;
  font-size: 12px;
}

.merchant-form__grid :deep(.el-input__wrapper),
.merchant-form__grid :deep(.el-select__wrapper) {
  border-radius: 8px;
  font-size: 13px;
}

.merchant-form__note {
  margin-top: 16px;
  color: #677168;
  font-size: 12px;
  line-height: 1.7;
}

@media (max-width: 768px) {
  .merchant-summary {
    flex-wrap: wrap;
    gap: 18px;
    padding: 14px;
  }
  .merchant-summary > p {
    width: 100%;
    margin-left: 0;
  }
  .merchant-search {
    width: 100%;
  }
  .merchant-form__grid {
    grid-template-columns: 1fr;
  }
  .merchant-form__grid .span-2 {
    grid-column: span 1;
  }
}
</style>
