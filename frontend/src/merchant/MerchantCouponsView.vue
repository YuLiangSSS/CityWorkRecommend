<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { merchantApi } from '@/api/merchant'

const list = ref([])
const loading = ref(true)
const dialog = ref(false)
const editing = ref(null)
const saving = ref(false)
const form = reactive({
  title: '', discountDesc: '', total: 100, expireAt: '', commissionRate: 0.1,
  jumpAppId: '', jumpPath: 'pages/index/index', claimRadiusM: 1000, status: 'ACTIVE'
})

function dateDefault() {
  const d = new Date(Date.now() + 30 * 86400000)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59`
}

async function load() {
  loading.value = true
  try { list.value = await merchantApi.coupons() || [] } catch (e) { ElMessage.error(e.message || '加载失败') }
  finally { loading.value = false }
}

function openNew() {
  editing.value = null
  Object.assign(form, { title: '', discountDesc: '', total: 100, expireAt: dateDefault(), commissionRate: 0.1, jumpAppId: '', jumpPath: 'pages/index/index', claimRadiusM: 1000, status: 'ACTIVE' })
  dialog.value = true
}
function openEdit(c) {
  editing.value = c
  Object.assign(form, {
    title: c.title || '', discountDesc: c.discountDesc || '', total: c.total || 100,
    expireAt: (c.expireAt || '').replace(' ', 'T').slice(0, 16), commissionRate: c.commissionRate || 0.1,
    jumpAppId: c.jumpAppId || '', jumpPath: c.jumpPath || '', claimRadiusM: c.claimRadiusM || 1000, status: c.status || 'ACTIVE'
  })
  dialog.value = true
}
async function save() {
  if (!form.title.trim()) { ElMessage.warning('请填写券标题'); return }
  saving.value = true
  try {
    const payload = { ...form, total: Number(form.total), commissionRate: Number(form.commissionRate), claimRadiusM: Number(form.claimRadiusM) }
    if (editing.value) await merchantApi.updateCoupon(editing.value.id, payload)
    else await merchantApi.createCoupon(payload)
    ElMessage.success(editing.value ? '优惠券已更新' : '优惠券已创建')
    dialog.value = false; await load()
  } catch (e) { ElMessage.error(e.message || '保存失败') }
  finally { saving.value = false }
}
async function toggle(c) {
  const next = c.status === 'ACTIVE' ? 'OFFLINE' : 'ACTIVE'
  try {
    await ElMessageBox.confirm(next === 'ACTIVE' ? '确认上架这张券？' : '确认下架这张券？', '优惠券状态', { type: 'warning' })
  } catch { return }
  try { await merchantApi.setCouponStatus(c.id, next); ElMessage.success('状态已更新'); await load() } catch (e) { ElMessage.error(e.message || '操作失败') }
}
onMounted(load)
</script>

<template>
  <div class="merchant-page">
    <div class="merchant-page__head">
      <div><span class="eyebrow">COUPON STUDIO</span><h1>优惠券管理</h1><p>给小程序添加「附近可领」的跳转券：用户领取后在「我的券包」出示券码或一键跳转品牌小程序。</p></div>
      <button class="merchant-btn" @click="openNew">＋ 新增优惠券</button>
    </div>

    <div v-if="loading" class="merchant-loading">正在加载…</div>
    <table v-else class="merchant-table">
      <thead><tr><th>券标题</th><th>优惠描述</th><th>发行 / 已领 / 已用</th><th>有效期</th><th>跳转小程序</th><th>状态</th><th>操作</th></tr></thead>
      <tbody>
        <tr v-for="c in list" :key="c.id">
          <td><strong>{{ c.title }}</strong><small>#{{ c.id }} · {{ c.claimRadiusM || 1000 }}米内弹窗</small></td>
          <td>{{ c.discountDesc }}</td>
          <td>{{ c.total }} / {{ c.claimed }} / {{ c.usedCount }}</td>
          <td>{{ String(c.expireAt || '').slice(0, 10) }}</td>
          <td><span v-if="c.jumpAppId">appId：{{ c.jumpAppId }}<br />path：{{ c.jumpPath || '-' }}</span><span v-else class="muted">未配置</span></td>
          <td><span class="merchant-tag" :class="c.status === 'ACTIVE' ? 'on' : 'off'">{{ c.status === 'ACTIVE' ? '投放中' : '已下架' }}</span></td>
          <td class="merchant-actions"><button @click="openEdit(c)">编辑</button><button @click="toggle(c)">{{ c.status === 'ACTIVE' ? '下架' : '上架' }}</button></td>
        </tr>
        <tr v-if="!list.length"><td colspan="7" class="merchant-empty">还没有优惠券，点右上角「新增优惠券」开始。</td></tr>
      </tbody>
    </table>

    <div v-if="dialog" class="merchant-mask" @click.self="dialog = false">
      <div class="merchant-modal">
        <div class="merchant-modal__head"><h2>{{ editing ? '编辑优惠券' : '新增优惠券' }}</h2><button @click="dialog = false">×</button></div>
        <div class="merchant-form">
          <label>券标题<input v-model="form.title" placeholder="例如：瑞幸咖啡 · 生椰拿铁 9.9 元券" /></label>
          <label>优惠描述<input v-model="form.discountDesc" placeholder="例如：新客专享：生椰拿铁 9.9 元" /></label>
          <div class="merchant-form__row">
            <label>发行数量<input v-model.number="form.total" type="number" min="1" /></label>
            <label>佣金比例<input v-model.number="form.commissionRate" type="number" step="0.01" /></label>
            <label>弹窗半径（米）<input v-model.number="form.claimRadiusM" type="number" min="1" /></label>
          </div>
          <label>有效期至<input v-model="form.expireAt" type="datetime-local" /></label>
          <div class="merchant-form__row">
            <label>跳转小程序 AppID<input v-model="form.jumpAppId" placeholder="例如 wx21c7506e98a2fe75" /></label>
            <label>跳转路径<input v-model="form.jumpPath" placeholder="pages/index/index" /></label>
          </div>
          <p class="merchant-form__tip">用户领券后，在「我的券包 → 出示券码」会看到「去商家小程序使用」按钮，点击调用 wx.navigateToMiniProgram。</p>
        </div>
        <div class="merchant-modal__foot"><button class="ghost" @click="dialog = false">取消</button><button class="merchant-btn" :disabled="saving" @click="save">{{ saving ? '保存中…' : '保存优惠券' }}</button></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.merchant-page { max-width: 1180px; margin: 0 auto; }
.eyebrow { color: var(--terracotta); font-size: 10px; letter-spacing: .16em; font-weight: 700; }
.merchant-page__head { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 20px; }
.merchant-page__head h1 { margin: 8px 0 4px; font-family: var(--font-display); font-size: 32px; color: var(--forest); }
.merchant-page__head p { margin: 0; color: var(--muted); font-size: 13px; }
.merchant-btn { height: 40px; padding: 0 20px; border-radius: 999px; background: var(--forest); color: var(--ivory); font-size: 13px; }
.merchant-loading { padding: 50px; text-align: center; }
.merchant-table { width: 100%; border-collapse: collapse; border-radius: 16px; overflow: hidden; background: var(--paper); font-size: 12px; }
.merchant-table th { padding: 12px 10px; background: var(--forest); color: var(--ivory); text-align: left; font-weight: 500; }
.merchant-table td { padding: 12px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
.merchant-table td strong { display: block; color: var(--forest); font-size: 13px; }
.merchant-table td small { color: var(--muted); }
.merchant-tag { padding: 3px 9px; border-radius: 999px; font-size: 11px; }
.merchant-tag.on { background: #e1ebdd; color: #1f4e3d; }
.merchant-tag.off { background: #eee; color: #888; }
.merchant-actions { white-space: nowrap; }
.merchant-actions button { color: var(--terracotta); margin-right: 8px; font-size: 12px; }
.merchant-empty { text-align: center; padding: 40px !important; color: var(--muted); }
.merchant-mask { position: fixed; inset: 0; z-index: 2000; display: grid; place-items: center; background: rgba(20,40,30,.45); }
.merchant-modal { width: 640px; max-width: 92vw; max-height: 92vh; overflow: auto; padding: 24px 26px; border-radius: 20px; background: var(--paper); }
.merchant-modal__head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
.merchant-modal__head h2 { font-size: 22px; color: var(--forest); }
.merchant-modal__head button { font-size: 24px; color: var(--muted); }
.merchant-form { display: flex; flex-direction: column; gap: 12px; }
.merchant-form label { display: flex; flex-direction: column; gap: 5px; color: var(--ink-soft); font-size: 12px; }
.merchant-form input { height: 36px; padding: 0 10px; border: 1px solid var(--line-dark); border-radius: 8px; background: #fff; font-size: 13px; }
.merchant-form__row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
.merchant-form__tip { color: var(--muted); font-size: 11px; line-height: 1.7; }
.merchant-modal__foot { display: flex; justify-content: flex-end; gap: 10px; margin-top: 18px; }
.merchant-modal__foot .ghost { padding: 0 18px; color: var(--muted); }
.muted { color: var(--muted); }
</style>
