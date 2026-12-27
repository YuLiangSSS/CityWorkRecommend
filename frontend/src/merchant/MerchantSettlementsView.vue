<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { merchantApi } from '@/api/merchant'

const list = ref([])
const loading = ref(true)
onMounted(async () => {
  try { list.value = await merchantApi.settlements() || [] } catch (e) { ElMessage.error(e.message || '加载失败') }
  finally { loading.value = false }
})
const statusText = (s) => ({ PAID: '已结算', PENDING: '待结算' })[s] || s
const money = (n) => `¥${Number(n || 0).toFixed(2)}`
</script>

<template>
  <div class="merchant-page">
    <div class="merchant-page__head"><div><span class="eyebrow">SETTLEMENT</span><h1>结算对账</h1><p>按周期汇总优惠券核销数据、平台抽佣与结算状态。</p></div></div>
    <div v-if="loading" class="merchant-loading">正在加载…</div>
    <table v-else class="merchant-table">
      <thead><tr><th>结算单</th><th>账期</th><th>订单数</th><th>核销金额</th><th>平台抽佣</th><th>状态</th></tr></thead>
      <tbody>
        <tr v-for="s in list" :key="s.id">
          <td>#{{ s.id }}</td><td>{{ String(s.periodStart || '').slice(0, 10) }} ~ {{ String(s.periodEnd || '').slice(0, 10) }}</td>
          <td>{{ s.orderCount }}</td><td>{{ money(s.totalAmount) }}</td><td>{{ money(s.commissionAmount) }}</td>
          <td><span class="merchant-tag">{{ statusText(s.status) }}</span></td>
        </tr>
        <tr v-if="!list.length"><td colspan="6" class="merchant-empty">暂无结算单，平台完成对账后会显示在这里。</td></tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.merchant-page { max-width: 1100px; margin: 0 auto; }
.eyebrow { color: var(--terracotta); font-size: 10px; letter-spacing: .16em; font-weight: 700; }
.merchant-page__head h1 { margin: 8px 0 4px; font-family: var(--font-display); font-size: 32px; color: var(--forest); }
.merchant-page__head p { margin: 0 0 20px; color: var(--muted); font-size: 13px; }
.merchant-loading { padding: 50px; text-align: center; }
.merchant-table { width: 100%; border-collapse: collapse; border-radius: 16px; overflow: hidden; background: var(--paper); font-size: 13px; }
.merchant-table th { padding: 12px; background: var(--forest); color: var(--ivory); text-align: left; font-weight: 500; }
.merchant-table td { padding: 14px 12px; border-bottom: 1px solid var(--line); }
.merchant-tag { padding: 3px 10px; border-radius: 999px; background: var(--gold-soft); color: #80682d; }
.merchant-empty { text-align: center; color: var(--muted); padding: 40px !important; }
</style>
