<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { merchantApi } from '@/api/merchant'

const router = useRouter()
const loading = ref(true)
const dash = ref({})
const profile = ref({})

async function load() {
  loading.value = true
  try {
    const [d, p] = await Promise.all([merchantApi.dashboard(), merchantApi.profile()])
    dash.value = d || {}
    profile.value = p || {}
  } catch (e) {
    ElMessage.error(e.message || '加载商家工作台失败')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="merchant-page">
    <div class="merchant-page__head">
      <div>
        <span class="eyebrow">MERCHANT WORKBENCH</span>
        <h1>商家工作台</h1>
        <p>{{ profile.merchantName || '合作商家' }} · {{ profile.address || '' }}</p>
      </div>
      <button class="merchant-btn" @click="router.push('/merchant/coupons')">＋ 新增跳转券</button>
    </div>

    <div v-if="loading" class="merchant-loading">正在加载…</div>
    <template v-else>
      <div class="merchant-stats">
        <div class="merchant-stat"><strong>{{ dash.couponCount || 0 }}</strong><span>券模板总数</span></div>
        <div class="merchant-stat"><strong>{{ dash.activeCouponCount || 0 }}</strong><span>投放中</span></div>
        <div class="merchant-stat"><strong>{{ dash.claimedCount || 0 }}</strong><span>已领取</span></div>
        <div class="merchant-stat"><strong>{{ dash.usedCount || 0 }}</strong><span>已核销</span></div>
        <div class="merchant-stat accent"><strong>{{ dash.usedRate || 0 }}%</strong><span>券核销率</span></div>
      </div>

      <div class="merchant-grid">
        <div class="merchant-card">
          <span class="eyebrow">COUPON STUDIO</span>
          <h3>给小程序用户一张附近优惠券</h3>
          <p>在「优惠券管理」里新建券模板：设置标题、面额描述、发行量、有效期。填写「跳转小程序 AppID / 路径」后，用户在小程序券包里点按钮即可跳到品牌小程序。</p>
          <button class="merchant-link-btn" @click="router.push('/merchant/coupons')">去管理优惠券 →</button>
        </div>
        <div class="merchant-card warm">
          <span class="eyebrow">NEARBY POPUP</span>
          <h3>附近有店，优惠自动来找你</h3>
          <p>小程序获取定位后会调用「附近优惠券」接口：当用户距您的门店在设定半径内（默认 1000 米），右上角会自动滑入一张轻量提醒卡，不遮挡页面；8 秒不点击自动滑出。点击即可领取到「我的券包」。</p>
          <button class="merchant-link-btn" @click="router.push('/merchant/settlements')">查看结算对账 →</button>
        </div>
      </div>

      <div class="merchant-card">
        <span class="eyebrow">STORE PROFILE</span>
        <h3>{{ profile.merchantName }}</h3>
        <p>{{ profile.description }}</p>
        <p class="merchant-meta">地址：{{ profile.address }}　·　联系人：{{ profile.contact }}　·　电话：{{ profile.phone }}　·　坐标：{{ profile.lat }}, {{ profile.lng }}</p>
      </div>
    </template>
  </div>
</template>

<style scoped>
.merchant-page { max-width: 1100px; margin: 0 auto; }
.eyebrow { color: var(--terracotta); font-size: 10px; letter-spacing: .16em; font-weight: 700; }
.merchant-page__head { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 22px; }
.merchant-page__head h1 { margin: 8px 0 4px; font-family: var(--font-display); font-size: 32px; color: var(--forest); }
.merchant-page__head p { margin: 0; color: var(--muted); font-size: 13px; }
.merchant-btn { height: 40px; padding: 0 20px; border-radius: 999px; background: var(--forest); color: var(--ivory); font-size: 13px; }
.merchant-loading { padding: 60px; text-align: center; color: var(--muted); }
.merchant-stats { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 16px; }
.merchant-stat { padding: 18px; border: 1px solid var(--line); border-radius: 16px; background: var(--paper); }
.merchant-stat strong { display: block; color: var(--forest); font-family: var(--font-display); font-size: 30px; }
.merchant-stat span { color: var(--muted); font-size: 12px; }
.merchant-stat.accent strong { color: var(--terracotta); }
.merchant-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 14px; }
.merchant-card { padding: 22px 24px; border: 1px solid var(--line); border-radius: 18px; background: var(--paper); }
.merchant-card.warm { background: var(--gold-soft); border-color: #e2d2a7; }
.merchant-card h3 { margin: 8px 0 8px; font-size: 19px; color: var(--forest); }
.merchant-card p { margin: 0 0 8px; color: var(--ink-soft); font-size: 13px; line-height: 1.8; }
.merchant-card .merchant-meta { color: var(--muted); font-size: 12px; }
.merchant-link-btn { margin-top: 6px; color: var(--terracotta); font-size: 13px; font-weight: 600; }
@media (max-width: 900px) { .merchant-stats { grid-template-columns: repeat(2, 1fr); } .merchant-grid { grid-template-columns: 1fr; } }
</style>
