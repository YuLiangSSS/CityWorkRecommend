<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, RefreshRight, Money, CircleCheck, Clock } from '@element-plus/icons-vue'
import AdminPageHeader from '@/components/AdminPageHeader.vue'
import EmptyState from '@/components/EmptyState.vue'
import { adminApi } from '@/api/admin'
import { formatDate } from '@/utils/format'

const loading = ref(true)
const settlements = ref([])
const merchants = ref([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const filters = reactive({ merchantId: '', status: '' })
const dialogOpen = ref(false)
const saving = ref(false)
const form = reactive({ merchantId: '', start: '', end: '' })

const totalPayable = computed(() =>
  settlements.value.filter((item) => item.status === 'PENDING').reduce((sum, item) => sum + Number(item.payable || 0), 0)
)
const totalCommission = computed(() =>
  settlements.value.reduce((sum, item) => sum + Number(item.commission || 0), 0)
)

async function loadData() {
  loading.value = true
  try {
    const [settlementData, merchantData] = await Promise.all([
      adminApi.getSettlements({
        merchantId: filters.merchantId || undefined,
        status: filters.status || undefined,
        page: page.value,
        size: size.value
      }),
      merchants.value.length ? Promise.resolve({ records: merchants.value }) : adminApi.getMerchants({ page: 1, size: 50 })
    ])
    settlements.value = settlementData.records || []
    total.value = settlementData.total || 0
    merchants.value = merchantData.records || merchants.value
  } catch (error) {
    ElMessage.error(error.message || '结算数据加载失败')
  } finally {
    loading.value = false
  }
}

function search() {
  page.value = 1
  loadData()
}

function openGenerate() {
  form.merchantId = merchants.value[0]?.id || ''
  form.start = '2026-05-01'
  form.end = '2026-05-31'
  dialogOpen.value = true
}

async function generate() {
  if (!form.merchantId || !form.start || !form.end) {
    ElMessage.warning('请选择商家与结算周期')
    return
  }
  saving.value = true
  try {
    await adminApi.generateSettlement({ ...form })
    dialogOpen.value = false
    ElMessage.success('结算单已生成')
    loadData()
  } catch (error) {
    ElMessage.error(error.message || '生成失败')
  } finally {
    saving.value = false
  }
}

async function pay(settlement) {
  try {
    await ElMessageBox.confirm(
      `确认将结算单 ${settlement.id} 标记为已结算？应付商家 ¥${Number(settlement.payable).toLocaleString()}。`,
      '标记已结算',
      { confirmButtonText: '确认结算', cancelButtonText: '取消', type: 'warning' }
    )
    await adminApi.paySettlement(settlement.id)
    settlement.status = 'SETTLED'
    ElMessage.success('结算单已标记为已结算')
    loadData()
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') ElMessage.error(error.message || '操作失败')
  }
}

onMounted(loadData)
</script>

<template>
  <div class="admin-settlements">
    <AdminPageHeader eyebrow="Finance & settlement" title="结算对账" description="按商家与周期核对核销流水、平台抽佣与应付金额。">
      <button class="settle-btn settle-btn--ghost" @click="loadData"><RefreshRight /> 刷新</button>
      <button class="settle-btn" @click="openGenerate"><Plus /> 生成结算单</button>
    </AdminPageHeader>

    <div class="settle-stats">
      <div class="settle-stat"><span class="settle-stat__icon"><Money /></span><div><strong>¥{{ totalPayable.toLocaleString() }}</strong><small>当前页待结算</small></div></div>
      <div class="settle-stat"><span class="settle-stat__icon is-gold"><CircleCheck /></span><div><strong>¥{{ totalCommission.toLocaleString() }}</strong><small>当前页平台服务费</small></div></div>
      <div class="settle-stat"><span class="settle-stat__icon is-green"><Clock /></span><div><strong>10%</strong><small>平台标准抽佣比例</small></div></div>
      <p>结算周期默认为自然月。点击「标记已结算」只记录本地结算状态，真实打款需财务系统接入。</p>
    </div>

    <div class="admin-card">
      <div class="settle-toolbar">
        <el-select v-model="filters.merchantId" placeholder="选择商家" clearable @change="search">
          <el-option v-for="merchant in merchants" :key="merchant.id" :label="merchant.name" :value="merchant.id" />
        </el-select>
        <el-select v-model="filters.status" placeholder="结算状态" clearable @change="search">
          <el-option label="待结算" value="PENDING" />
          <el-option label="已结算" value="SETTLED" />
        </el-select>
        <button class="settle-btn" @click="search">筛选</button>
      </div>

      <el-table v-loading="loading" :data="settlements" row-key="id">
        <el-table-column prop="id" label="结算单号" width="145" />
        <el-table-column prop="merchantName" label="商家" width="125" />
        <el-table-column prop="period" label="结算周期" min-width="170" />
        <el-table-column label="核销订单" width="90">
          <template #default="{ row }">{{ row.orderCount }} 单</template>
        </el-table-column>
        <el-table-column label="核销金额" width="105">
          <template #default="{ row }">¥{{ Number(row.gross).toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="平台抽佣" width="105">
          <template #default="{ row }">¥{{ Number(row.commission).toLocaleString() }}</template>
        </el-table-column>
        <el-table-column label="应付金额" width="110">
          <template #default="{ row }"><strong class="payable">¥{{ Number(row.payable).toLocaleString() }}</strong></template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }"><span class="settle-status" :class="{ 'is-settled': row.status === 'SETTLED' }">{{ row.status === 'SETTLED' ? '已结算' : '待结算' }}</span></template>
        </el-table-column>
        <el-table-column label="生成时间" width="160">
          <template #default="{ row }">{{ formatDate(row.createdAt, true) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="105" fixed="right">
          <template #default="{ row }">
            <button v-if="row.status === 'PENDING'" class="pay-action" @click="pay(row)">标记已结算</button>
            <span v-else class="pay-done">已完成</span>
          </template>
        </el-table-column>
        <template #empty><EmptyState title="暂无结算单" description="选择商家与周期生成第一笔结算。" compact /></template>
      </el-table>
      <div class="settle-pagination">
        <el-pagination background layout="prev, pager, next" :total="total" :page-size="size" :current-page="page" @current-change="(value) => { page = value; loadData() }" />
      </div>
    </div>

    <el-dialog v-model="dialogOpen" title="生成结算单" width="450px">
      <div class="settle-form">
        <label class="field-label">商家</label>
        <el-select v-model="form.merchantId" style="width: 100%">
          <el-option v-for="merchant in merchants" :key="merchant.id" :label="merchant.name" :value="merchant.id" />
        </el-select>
        <label class="field-label">结算周期</label>
        <div class="settle-date-range">
          <el-date-picker v-model="form.start" type="date" value-format="YYYY-MM-DD" placeholder="开始日期" />
          <span>至</span>
          <el-date-picker v-model="form.end" type="date" value-format="YYYY-MM-DD" placeholder="结束日期" />
        </div>
        <p class="settle-form__note">系统会以核销时间为准归集订单，按 10% 平台服务费自动计算应付金额。</p>
      </div>
      <template #footer>
        <button class="settle-btn settle-btn--ghost" @click="dialogOpen = false">取消</button>
        <button class="settle-btn" :disabled="saving" @click="generate">{{ saving ? '生成中…' : '生成结算单' }}</button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.settle-btn {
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

.settle-btn svg {
  width: 14px;
}

.settle-btn--ghost {
  border-color: #ddd6c8;
  background: #fffdf7;
  color: var(--forest);
}

.settle-stats {
  display: flex;
  align-items: center;
  gap: 38px;
  margin-bottom: 16px;
  padding: 18px 23px;
  border: 1px solid #e2dccf;
  border-radius: 14px;
  background: #fffdf7;
}

.settle-stat {
  display: flex;
  align-items: center;
  gap: 10px;
}

.settle-stat__icon {
  display: grid;
  width: 41px;
  height: 41px;
  place-items: center;
  border-radius: 50%;
  background: #eaf3ec;
  color: var(--forest);
}

.settle-stat__icon.is-gold {
  background: #f4ebd6;
  color: #a27c36;
}

.settle-stat__icon.is-green {
  background: #e8f0e9;
  color: #5a8167;
}

.settle-stat__icon svg {
  width: 18px;
}

.settle-stat div {
  display: flex;
  flex-direction: column;
}

.settle-stat strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 500;
  line-height: 1.1;
}

.settle-stat small {
  color: #5f6b63;
  font-size: 14px;
}

.settle-stats > p {
  max-width: 520px;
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

.settle-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 19px;
  border-bottom: 1px solid #eee8dc;
}

.settle-toolbar :deep(.el-select) {
  width: 162px;
}

.settle-toolbar :deep(.el-select__wrapper) {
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

.payable {
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
}

.settle-status {
  padding: 2px 8px;
  border-radius: 119px;
  background: #f7eedb;
  color: #a27c36;
  font-size: 14px;
}

.settle-status.is-settled {
  background: #eaf3ec;
  color: #527a5f;
}

.pay-action {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--forest);
  font-size: 14px;
  cursor: pointer;
}

.pay-done {
  color: #5f6b63;
  font-size: 14px;
}

.settle-pagination {
  display: flex;
  justify-content: flex-end;
  padding: 14px 19px;
  border-top: 1px solid #eee8dc;
}

.settle-form .field-label {
  margin-top: 16px;
  margin-bottom: 6px;
  font-size: 15px;
}

.settle-date-range {
  display: flex;
  align-items: center;
  gap: 8px;
}

.settle-date-range :deep(.el-date-editor) {
  flex: 1;
  width: auto;
}

.settle-date-range > span {
  color: #5f6b63;
  font-size: 14px;
}

.settle-form__note {
  margin-top: 17px;
  padding: 12px;
  border-radius: 8px;
  background: #faf6eb;
  color: #9b793d;
  font-size: 14px;
  line-height: 1.7;
}

@media (max-width: 768px) {
  .settle-stats {
    flex-wrap: wrap;
    gap: 18px;
    padding: 16px;
  }
  .settle-stats > p {
    width: 100%;
    margin-left: 0;
  }
  .settle-toolbar {
    flex-wrap: wrap;
  }
}
</style>
