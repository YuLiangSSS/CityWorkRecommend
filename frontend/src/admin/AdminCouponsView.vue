<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, EditPen, RefreshRight, Ticket } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { adminApi } from '@/api/admin'

const loading = ref(true)
const coupons = ref([])
const merchants = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const filters = reactive({ merchantId: '', status: '' })
const dialogOpen = ref(false)
const editingId = ref(null)
const saving = ref(false)
const form = reactive({
  merchantId: '',
  title: '',
  type: 'DISCOUNT',
  discount: '',
  threshold: 0,
  total: 500,
  expireAt: '',
  status: 'ACTIVE'
})

async function loadData() {
  loading.value = true
  try {
    const [couponData, merchantData] = await Promise.all([
      adminApi.getCoupons({
        merchantId: filters.merchantId || undefined,
        status: filters.status || undefined,
        page: page.value,
        size: size.value
      }),
      merchants.value.length ? Promise.resolve({ records: merchants.value }) : adminApi.getMerchants({ page: 1, size: 50 })
    ])
    coupons.value = couponData.records || []
    total.value = couponData.total || 0
    merchants.value = merchantData.records || merchants.value
  } catch (error) {
    ElMessage.error(error.message || '券模板加载失败')
  } finally {
    loading.value = false
  }
}

function search() {
  page.value = 1
  loadData()
}

function openCreate() {
  editingId.value = null
  Object.assign(form, {
    merchantId: merchants.value[0]?.id || '',
    title: '',
    type: 'DISCOUNT',
    discount: '',
    threshold: 0,
    total: 500,
    expireAt: '',
    status: 'ACTIVE'
  })
  dialogOpen.value = true
}

function openEdit(coupon) {
  editingId.value = coupon.id
  Object.assign(form, {
    merchantId: coupon.merchantId,
    title: coupon.title,
    type: coupon.type,
    discount: coupon.discount,
    threshold: coupon.threshold,
    total: coupon.total,
    expireAt: coupon.expireAt,
    status: coupon.status
  })
  dialogOpen.value = true
}

async function save() {
  if (!form.merchantId || !form.title || !form.discount || !form.expireAt) {
    ElMessage.warning('请完整填写商家、券名称、优惠内容与有效期')
    return
  }
  saving.value = true
  try {
    if (editingId.value) {
      await adminApi.updateCoupon(editingId.value, { ...form })
      ElMessage.success('券模板已更新')
    } else {
      await adminApi.createCoupon({ ...form })
      ElMessage.success('券模板已创建')
    }
    dialogOpen.value = false
    loadData()
  } catch (error) {
    ElMessage.error(error.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function toggleStatus(coupon) {
  const next = coupon.status === 'ACTIVE' ? 'ENDED' : 'ACTIVE'
  try {
    await adminApi.updateCoupon(coupon.id, { ...coupon, status: next })
    coupon.status = next
    ElMessage.success(next === 'ACTIVE' ? '券模板已启用' : '券模板已停用')
  } catch (error) {
    ElMessage.error(error.message || '操作失败')
  }
}

onMounted(loadData)
</script>

<template>
  <div class="admin-coupons">
    <AdminPageHeader eyebrow="Coupon factory" title="券模板管理" description="创建沿途商户优惠券，控制预算、有效期与领取状态。">
      <button class="coupon-btn coupon-btn--ghost" @click="loadData"><RefreshRight /> 刷新</button>
      <button class="coupon-btn" @click="openCreate"><Plus /> 新增券模板</button>
    </AdminPageHeader>

    <div class="coupon-summary">
      <div><span class="coupon-summary__icon"><Ticket /></span><div><strong>{{ total }}</strong><small>券模板总数</small></div></div>
      <div><span class="coupon-summary__icon is-orange">%</span><div><strong>61.8%</strong><small>整体核销率</small></div></div>
      <div><span class="coupon-summary__icon is-gold">¥</span><div><strong>3,900</strong><small>未核销预算</small></div></div>
      <p>券模板创建后由用户打卡点触发展示，领取与核销记录可在结算对账中查看。</p>
    </div>

    <div class="admin-card">
      <div class="coupon-toolbar">
        <el-select v-model="filters.merchantId" placeholder="按商家筛选" clearable @change="search">
          <el-option v-for="merchant in merchants" :key="merchant.id" :label="merchant.name" :value="merchant.id" />
        </el-select>
        <el-select v-model="filters.status" placeholder="券状态" clearable @change="search">
          <el-option label="生效中" value="ACTIVE" />
          <el-option label="已结束" value="ENDED" />
        </el-select>
        <button class="coupon-btn" @click="search">筛选</button>
      </div>

      <el-table v-loading="loading" :data="coupons" row-key="id">
        <el-table-column label="券名称" min-width="220">
          <template #default="{ row }">
            <div class="coupon-cell">
              <div class="coupon-cell__ticket">{{ row.type === 'CASH' ? '¥' : '%' }}</div>
              <div><strong>{{ row.title }}</strong><span>{{ row.merchantName }}</span></div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="优惠内容" width="260">
          <template #default="{ row }"><span class="discount-text">{{ row.discount }}</span></template>
        </el-table-column>
        <el-table-column label="使用门槛" width="105">
          <template #default="{ row }">{{ row.threshold ? `满 ${row.threshold} 元` : '无门槛' }}</template>
        </el-table-column>
        <el-table-column label="发行 / 领取 / 核销" width="165">
          <template #default="{ row }">{{ row.total }} / {{ row.claimed }} / {{ row.used }}</template>
        </el-table-column>
        <el-table-column label="核销率" width="95">
          <template #default="{ row }">{{ row.claimed ? Math.round((row.used / row.claimed) * 100) : 0 }}%</template>
        </el-table-column>
        <el-table-column prop="expireAt" label="有效期至" width="200" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }"><span class="coupon-status" :class="{ 'is-ended': row.status !== 'ACTIVE' }">{{ row.status === 'ACTIVE' ? '生效中' : '已结束' }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="155" fixed="right">
          <template #default="{ row }">
            <div class="coupon-actions">
              <button @click="openEdit(row)"><EditPen /> 编辑</button>
              <button :class="{ 'is-danger': row.status === 'ACTIVE' }" @click="toggleStatus(row)">{{ row.status === 'ACTIVE' ? '停用' : '启用' }}</button>
            </div>
          </template>
        </el-table-column>
        <template #empty><EmptyState title="暂无券模板" description="新增第一张沿途优惠券吧。" compact /></template>
      </el-table>
      <div class="coupon-pagination">
        <el-pagination background layout="prev, pager, next" :total="total" :page-size="size" :current-page="page" @current-change="(value) => { page = value; loadData() }" />
      </div>
    </div>

    <el-dialog v-model="dialogOpen" :title="editingId ? '编辑券模板' : '新增券模板'" width="540px">
      <div class="coupon-form">
        <div class="coupon-form__grid">
          <div><label class="field-label">所属商家</label><el-select v-model="form.merchantId" style="width: 100%"><el-option v-for="merchant in merchants" :key="merchant.id" :label="merchant.name" :value="merchant.id" /></el-select></div>
          <div><label class="field-label">券类型</label><el-select v-model="form.type" style="width: 100%"><el-option label="折扣券" value="DISCOUNT" /><el-option label="满减券" value="CASH" /></el-select></div>
          <div class="span-2"><label class="field-label">券名称</label><el-input v-model="form.title" placeholder="例如：手冲咖啡第二杯半价" /></div>
          <div><label class="field-label">优惠内容</label><el-input v-model="form.discount" placeholder="例如：8 折 / 立减 5 元" /></div>
          <div><label class="field-label">使用门槛（元）</label><el-input-number v-model="form.threshold" :min="0" style="width: 100%" /></div>
          <div><label class="field-label">发行总量</label><el-input-number v-model="form.total" :min="1" style="width: 100%" /></div>
          <div><label class="field-label">有效期至</label><el-date-picker v-model="form.expireAt" type="date" value-format="YYYY-MM-DD" style="width: 100%" /></div>
          <div><label class="field-label">状态</label><el-select v-model="form.status" style="width: 100%"><el-option label="生效中" value="ACTIVE" /><el-option label="已结束" value="ENDED" /></el-select></div>
        </div>
        <div class="coupon-form__note"><Ticket /> 创建后不可修改已领取数量，请确认发行量后再保存。</div>
      </div>
      <template #footer>
        <button class="coupon-btn coupon-btn--ghost" @click="dialogOpen = false">取消</button>
        <button class="coupon-btn" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存券模板' }}</button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.coupon-btn {
  height: 41px;
  padding: 0 16px;
  border: 1px solid var(--forest);
  border-radius: 10px;
  background: var(--forest);
  color: #fffdf7;
  font-size: 15px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.coupon-btn svg {
  width: 14px;
}

.coupon-btn--ghost {
  border-color: #ddd6c8;
  background: #fffdf7;
  color: var(--forest);
}

.coupon-summary {
  display: flex;
  align-items: center;
  gap: 36px;
  margin-bottom: 16px;
  padding: 18px 23px;
  border: 1px solid #e2dccf;
  border-radius: 14px;
  background: #fffdf7;
}

.coupon-summary > div {
  display: flex;
  align-items: center;
  gap: 10px;
}

.coupon-summary__icon {
  display: grid;
  width: 41px;
  height: 41px;
  place-items: center;
  border-radius: 50%;
  background: #eaf3ec;
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 19px;
}

.coupon-summary__icon.is-orange {
  background: #f8e7df;
  color: var(--terracotta);
}

.coupon-summary__icon.is-gold {
  background: #f4ebd6;
  color: #a27c36;
}

.coupon-summary__icon svg {
  width: 18px;
}

.coupon-summary div div {
  display: flex;
  flex-direction: column;
}

.coupon-summary strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 500;
  line-height: 1.1;
}

.coupon-summary small {
  color: #5f6b63;
  font-size: 14px;
}

.coupon-summary > p {
  max-width: 456px;
  margin-left: auto;
  color: #677168;
  font-size: 14px;
  line-height: 1.7;
}

.admin-card {
  overflow: hidden;
  border: 1px solid #e2dccf;
  border-radius: 16px;
  background: #fffdf7;
}

.coupon-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 19px;
  border-bottom: 1px solid #eee8dc;
}

.coupon-toolbar :deep(.el-select) {
  width: 162px;
}

.coupon-toolbar :deep(.el-select__wrapper) {
  min-height: 41px;
  border-radius: 10px;
  font-size: 15px;
}

.admin-card :deep(.el-table) {
  --el-table-header-bg-color: #faf8f1;
  --el-table-border-color: #eee8dc;
  font-size: 15px;
}

.admin-card :deep(.el-table th.el-table__cell) {
  color: #5a685e;
  font-size: 14px;
}

.coupon-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.coupon-cell__ticket {
  display: grid;
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px dashed var(--terracotta);
  border-radius: 7px;
  background: #fdf0e9;
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 18px;
}

.coupon-cell div:last-child {
  display: flex;
  flex-direction: column;
}

.coupon-cell strong {
  color: var(--ink);
  font-size: 15px;
}

.coupon-cell span {
  color: #5f6b63;
  font-size: 14px;
}

.discount-text {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 20px;
  font-weight: 500;
}

.coupon-status {
  padding: 2px 8px;
  border-radius: 119px;
  background: #eaf3ec;
  color: #527a5f;
  font-size: 14px;
}

.coupon-status.is-ended {
  background: #f2eee4;
  color: #6b7469;
}

.coupon-actions {
  display: flex;
  gap: 8px;
}

.coupon-actions button {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--forest);
  font-size: 14px;
  cursor: pointer;
}

.coupon-actions button.is-danger {
  color: var(--terracotta);
}

.coupon-actions svg {
  width: 12px;
}

.coupon-pagination {
  display: flex;
  justify-content: flex-end;
  padding: 14px 19px;
  border-top: 1px solid #eee8dc;
}

.coupon-form__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 14px;
}

.coupon-form__grid .span-2 {
  grid-column: span 2;
}

.coupon-form__grid .field-label {
  margin-bottom: 5px;
  font-size: 14px;
}

.coupon-form__grid :deep(.el-input__wrapper),
.coupon-form__grid :deep(.el-select__wrapper),
.coupon-form__grid :deep(.el-input-number) {
  border-radius: 8px;
  font-size: 15px;
}

.coupon-form__note {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 17px;
  padding: 11px;
  border-radius: 8px;
  background: #faf6eb;
  color: #9b793d;
  font-size: 14px;
}

.coupon-form__note svg {
  width: 14px;
}

@media (max-width: 768px) {
  .coupon-summary {
    flex-wrap: wrap;
    gap: 18px;
    padding: 16px;
  }
  .coupon-summary > p {
    width: 100%;
    margin-left: 0;
  }
  .coupon-toolbar {
    flex-wrap: wrap;
  }
  .coupon-form__grid {
    grid-template-columns: 1fr;
  }
  .coupon-form__grid .span-2 {
    grid-column: span 1;
  }
}
</style>
