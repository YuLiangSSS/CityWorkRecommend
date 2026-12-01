<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowRight, Discount, Location, Tickets, CopyDocument, Star } from '@element-plus/icons-vue'
import PageLoader from '@/components/PageLoader.vue'
import EmptyState from '@/components/EmptyState.vue'
import SmartImage from '@/components/SmartImage.vue'
import { couponsApi } from '@/api/coupons'
import { formatDate } from '@/utils/format'

const router = useRouter()
const activeTab = ref('mine')
const activeStatus = ref('')
const loading = ref(true)
const myCoupons = ref([])
const nearbyCoupons = ref([])
const useOpen = ref(false)
const selectedCoupon = ref(null)
const claimingId = ref(null)
const using = ref(false)

const statusTabs = [
  { value: '', label: '全部' },
  { value: 'UNUSED', label: '待使用' },
  { value: 'USED', label: '已使用' }
]

const visibleCoupons = computed(() => {
  const list = activeTab.value === 'mine' ? myCoupons.value : nearbyCoupons.value
  if (!activeStatus.value || activeTab.value !== 'mine') return list
  return list.filter((coupon) => coupon.status === activeStatus.value)
})
const unusedCount = computed(() => myCoupons.value.filter((item) => item.status === 'UNUSED').length)
const savedAmount = computed(() => myCoupons.value.filter((item) => item.status === 'USED').length * 18)

async function loadCoupons() {
  loading.value = true
  try {
    const [mine, nearby] = await Promise.all([couponsApi.my(), couponsApi.nearby()])
    myCoupons.value = mine || []
    nearbyCoupons.value = (nearby || []).filter((coupon) => !coupon.claimed)
  } catch (error) {
    ElMessage.error(error.message || '券包加载失败')
  } finally {
    loading.value = false
  }
}

async function claim(coupon) {
  claimingId.value = coupon.id
  try {
    await couponsApi.claim(coupon.id)
    ElMessage.success('领券成功，已放入你的券包')
    await loadCoupons()
  } catch (error) {
    ElMessage.error(error.message || '领取失败')
  } finally {
    claimingId.value = null
  }
}

function openCoupon(coupon) {
  if (activeTab.value === 'nearby') {
    claim(coupon)
    return
  }
  selectedCoupon.value = coupon
  useOpen.value = true
}

async function copyCode() {
  try {
    await navigator.clipboard.writeText(selectedCoupon.value.code)
    ElMessage.success('券码已复制')
  } catch {
    ElMessage.info(selectedCoupon.value.code)
  }
}

async function simulateUse() {
  if (!selectedCoupon.value) return
  using.value = true
  try {
    await couponsApi.use(selectedCoupon.value.id, selectedCoupon.value.code)
    selectedCoupon.value.status = 'USED'
    useOpen.value = false
    ElMessage.success('模拟核销成功，商家端将收到结算记录')
    await loadCoupons()
  } catch (error) {
    ElMessage.error(error.message || '核销失败')
  } finally {
    using.value = false
  }
}

onMounted(loadCoupons)
</script>

<template>
  <div class="coupons-page">
    <header class="coupons-header">
      <div class="coupons-header__inner">
        <div>
          <span class="eyebrow">Little perks on the way</span>
          <h1 class="display-title">路上小确幸，<br /><em>顺手揣进口袋。</em></h1>
          <p>打卡点附近的咖啡、面包与一碗热面。巷游把沿途的优惠收好了，等你走到那里。</p>
        </div>
        <div class="coupons-header__ticket">
          <span class="coupons-header__ticket-top">CITYWALK<br />PERKS</span>
          <strong>{{ unusedCount }}</strong>
          <small>张待使用</small>
          <i></i>
        </div>
      </div>
    </header>

    <div class="coupons-content">
      <div class="coupon-summary">
        <div><span class="eyebrow">Your wallet</span><strong>{{ myCoupons.length }}</strong><small>张已领取</small></div>
        <div><span>待使用</span><strong class="is-orange">{{ unusedCount }}</strong><small>别让券等太久</small></div>
        <div><span>已省下</span><strong>¥{{ savedAmount }}</strong><small>小快乐也是快乐</small></div>
        <button @click="router.push('/membership')"><Star /> 会员每月领更多券 <ArrowRight /></button>
      </div>

      <div class="coupons-toolbar">
        <div class="coupon-tabs">
          <button :class="{ 'is-active': activeTab === 'mine' }" @click="activeTab = 'mine'; activeStatus = ''">
            <Tickets /> 我的券
          </button>
          <button :class="{ 'is-active': activeTab === 'nearby' }" @click="activeTab = 'nearby'; activeStatus = ''">
            <Location /> 附近可领
          </button>
        </div>
        <div v-if="activeTab === 'mine'" class="coupon-status">
          <button v-for="tab in statusTabs" :key="tab.value" :class="{ 'is-active': activeStatus === tab.value }" @click="activeStatus = tab.value">
            {{ tab.label }}
          </button>
        </div>
      </div>

      <PageLoader v-if="loading" :count="3" />
      <div v-else-if="!visibleCoupons.length" class="coupon-empty">
        <EmptyState
          :title="activeTab === 'mine' ? '券包还是空的' : '附近暂时没有可领的券'"
          description="去路线打卡点附近走走，新的小惊喜会出现在路上。"
          action-text="发现路线"
          @action="router.push('/routes')"
        />
      </div>
      <div v-else class="coupon-grid">
        <article
          v-for="coupon in visibleCoupons"
          :key="coupon.id"
          class="coupon-card"
          :class="{ 'is-used': coupon.status === 'USED', 'is-nearby': activeTab === 'nearby' }"
          @click="openCoupon(coupon)"
        >
          <div class="coupon-card__visual" :style="{ '--coupon-color': coupon.color || '#1F4E3D' }">
            <SmartImage :src="coupon.coverUrl" :alt="coupon.merchantName" :seed="coupon.id" />
            <div class="coupon-card__overlay"></div>
            <span class="coupon-card__merchant">{{ coupon.merchantName }}</span>
            <div class="coupon-card__discount">{{ coupon.discount }}</div>
            <div v-if="activeTab === 'nearby' && coupon.distance" class="coupon-card__distance"><Location />{{ coupon.distance }}m</div>
          </div>
          <div class="coupon-card__body">
            <div class="coupon-card__title-row">
              <span class="coupon-card__tag">{{ activeTab === 'mine' ? (coupon.status === 'USED' ? '已使用' : '待使用') : '可领取' }}</span>
              <span class="coupon-card__expiry">有效期至 {{ coupon.expireAt }}</span>
            </div>
            <h3>{{ coupon.title }}</h3>
            <p>{{ coupon.description }}</p>
            <div class="coupon-card__foot">
              <span>{{ coupon.threshold }}</span>
              <button v-if="activeTab === 'mine' && coupon.status === 'UNUSED'">查看券码 →</button>
              <button v-else-if="activeTab === 'nearby'" :disabled="claimingId === coupon.id">
                {{ claimingId === coupon.id ? '领取中…' : '立即领取 +' }}
              </button>
              <span v-else class="coupon-card__used-mark">已核销</span>
            </div>
          </div>
          <span class="coupon-card__cut coupon-card__cut--top"></span>
          <span class="coupon-card__cut coupon-card__cut--bottom"></span>
        </article>
      </div>

      <div class="coupons-note">
        <div class="coupons-note__icon"><Discount /></div>
        <div><strong>券从哪里来？</strong><p>在路线打卡点附近会自动展示合作商家的优惠券。领券后到店出示券码即可核销，平台按核销金额收取服务费。</p></div>
        <button @click="router.push('/routes')">去打卡 <span>→</span></button>
      </div>
    </div>

    <el-dialog v-model="useOpen" title="优惠券详情" width="420px">
      <div v-if="selectedCoupon" class="coupon-dialog">
        <div class="coupon-dialog__merchant">
          <span class="coupon-dialog__icon"><Tickets /></span>
          <div><strong>{{ selectedCoupon.merchantName }}</strong><small>{{ selectedCoupon.title }}</small></div>
        </div>
        <div class="coupon-dialog__code">
          <span>出示券码给商家</span>
          <strong>{{ selectedCoupon.code || 'CW-DEMO-0001' }}</strong>
          <button @click="copyCode"><CopyDocument /> 复制</button>
        </div>
        <div class="coupon-dialog__meta">
          <span>{{ selectedCoupon.discount }} · {{ selectedCoupon.threshold }}</span>
          <span>有效期至 {{ selectedCoupon.expireAt }}</span>
        </div>
        <p class="coupon-dialog__hint">演示环境可直接点击下方按钮模拟商家核销。</p>
      </div>
      <template #footer>
        <button class="btn btn--ghost btn--sm" @click="useOpen = false">关闭</button>
        <button v-if="selectedCoupon?.status === 'UNUSED'" class="btn btn--accent btn--sm" :disabled="using" @click="simulateUse">模拟核销</button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.coupons-page {
  min-height: 100vh;
}

.coupons-header {
  position: relative;
  overflow: hidden;
  padding: 66px 0 54px;
  background:
    radial-gradient(circle at 82% 27%, rgba(230, 106, 60, 0.11), transparent 23%),
    linear-gradient(135deg, #eee9db, #f8f4ea);
  border-bottom: 1px solid var(--line);
}

.coupons-header__inner {
  display: flex;
  width: min(var(--content), calc(100% - 64px));
  align-items: center;
  justify-content: space-between;
  gap: 30px;
  margin: 0 auto;
}

.coupons-header h1 {
  margin-top: 12px;
  color: var(--forest-deep);
  font-size: clamp(40px, 4.7vw, 58px);
}

.coupons-header h1 em {
  color: var(--terracotta);
  font-style: normal;
}

.coupons-header p {
  max-width: 500px;
  margin-top: 13px;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.9;
}

.coupons-header__ticket {
  position: relative;
  display: flex;
  width: 150px;
  height: 190px;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 1px dashed var(--terracotta);
  border-radius: 15px;
  background: var(--terracotta-soft);
  color: var(--terracotta);
  transform: rotate(6deg);
}

.coupons-header__ticket::before,
.coupons-header__ticket::after {
  position: absolute;
  left: -8px;
  width: 15px;
  height: 15px;
  border-radius: 50%;
  content: '';
  background: var(--ivory);
}

.coupons-header__ticket::before {
  top: 32%;
}

.coupons-header__ticket::after {
  bottom: 31%;
  left: auto;
  right: -8px;
}

.coupons-header__ticket-top {
  position: absolute;
  top: 16px;
  left: 17px;
  color: rgba(230, 106, 60, 0.55);
  font-size: 7px;
  font-weight: 700;
  letter-spacing: 0.16em;
  line-height: 1.4;
}

.coupons-header__ticket strong {
  font-family: var(--font-display);
  font-size: 64px;
  font-weight: 500;
  line-height: 1;
}

.coupons-header__ticket small {
  color: rgba(230, 106, 60, 0.6);
  font-size: 8px;
}

.coupons-header__ticket i {
  position: absolute;
  right: 17px;
  bottom: 16px;
  left: 17px;
  border-bottom: 1px dashed rgba(230, 106, 60, 0.3);
}

.coupons-content {
  width: min(1050px, calc(100% - 64px));
  margin: 0 auto;
  padding: 28px 0 100px;
}

.coupon-summary {
  display: grid;
  grid-template-columns: repeat(3, 1fr) 1.5fr;
  gap: 20px;
  padding: 20px 24px;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--paper);
}

.coupon-summary > div {
  display: flex;
  flex-direction: column;
  border-right: 1px dashed var(--line);
}

.coupon-summary > div:nth-child(3) {
  border-right: 0;
}

.coupon-summary span {
  color: var(--muted);
  font-size: 8px;
}

.coupon-summary strong {
  margin-top: 2px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 29px;
  font-weight: 500;
  line-height: 1.2;
}

.coupon-summary strong.is-orange {
  color: var(--terracotta);
}

.coupon-summary small {
  color: var(--line-dark);
  font-size: 7px;
}

.coupon-summary > button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 0;
  border-radius: 12px;
  background: var(--forest);
  color: var(--ivory);
  font-size: 9px;
  cursor: pointer;
}

.coupon-summary > button svg {
  width: 13px;
  color: var(--gold);
}

.coupons-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 28px 2px 19px;
}

.coupon-tabs {
  display: flex;
  gap: 5px;
  padding: 4px;
  border: 1px solid var(--line);
  border-radius: 999px;
  background: var(--paper);
}

.coupon-tabs button {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 8px 15px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 10px;
  cursor: pointer;
}

.coupon-tabs button.is-active {
  background: var(--forest);
  color: var(--paper);
}

.coupon-tabs svg {
  width: 13px;
}

.coupon-status {
  display: flex;
  gap: 14px;
}

.coupon-status button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 9px;
  cursor: pointer;
}

.coupon-status button.is-active {
  color: var(--terracotta);
  font-weight: 650;
}

.coupon-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.coupon-card {
  position: relative;
  display: flex;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: 18px;
  background: var(--paper);
  box-shadow: var(--shadow-1);
  cursor: pointer;
  transition: transform 0.3s var(--ease), box-shadow 0.3s ease;
}

.coupon-card:hover {
  box-shadow: var(--shadow-2);
  transform: translateY(-3px);
}

.coupon-card__visual {
  position: relative;
  width: 37%;
  min-height: 190px;
  overflow: hidden;
  flex: 0 0 auto;
}

.coupon-card__visual :deep(.smart-image),
.coupon-card__visual :deep(img) {
  height: 100%;
}

.coupon-card__overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(10, 28, 20, 0.06), color-mix(in srgb, var(--coupon-color) 78%, transparent));
}

.coupon-card__merchant {
  position: absolute;
  top: 14px;
  left: 14px;
  color: rgba(255, 253, 247, 0.78);
  font-size: 8px;
  letter-spacing: 0.08em;
}

.coupon-card__discount {
  position: absolute;
  right: 13px;
  bottom: 18px;
  left: 13px;
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 26px;
  font-weight: 500;
  line-height: 1.2;
}

.coupon-card__distance {
  position: absolute;
  top: 12px;
  right: 12px;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 7px;
  border-radius: 99px;
  background: rgba(247, 243, 232, 0.85);
  color: var(--forest);
  font-size: 7px;
}

.coupon-card__distance svg {
  width: 8px;
}

.coupon-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 17px;
}

.coupon-card__title-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.coupon-card__tag {
  padding: 2px 6px;
  border-radius: 99px;
  background: var(--forest-soft);
  color: var(--forest);
  font-size: 7px;
}

.coupon-card__expiry {
  color: var(--line-dark);
  font-size: 7px;
}

.coupon-card h3 {
  margin-top: 10px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 19px;
  font-weight: 600;
  line-height: 1.4;
}

.coupon-card__body > p {
  display: -webkit-box;
  overflow: hidden;
  margin-top: 4px;
  color: var(--muted);
  font-size: 9px;
  line-height: 1.7;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.coupon-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
  padding-top: 13px;
  border-top: 1px dashed var(--line);
}

.coupon-card__foot > span {
  color: var(--terracotta);
  font-size: 8px;
}

.coupon-card__foot button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--forest);
  font-size: 8px;
  font-weight: 650;
  cursor: pointer;
}

.coupon-card.is-nearby .coupon-card__foot button {
  padding: 5px 9px;
  border-radius: 99px;
  background: var(--terracotta);
  color: white;
}

.coupon-card.is-used {
  opacity: 0.6;
  filter: grayscale(0.5);
}

.coupon-card__used-mark {
  color: var(--muted) !important;
}

.coupon-card__cut {
  position: absolute;
  left: 35.2%;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--ivory);
}

.coupon-card__cut--top {
  top: -7px;
}

.coupon-card__cut--bottom {
  bottom: -7px;
}

.coupons-note {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-top: 29px;
  padding: 20px 23px;
  border: 1px dashed var(--line-dark);
  border-radius: 15px;
}

.coupons-note__icon {
  display: grid;
  width: 36px;
  height: 36px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--gold-soft);
  color: #94722f;
}

.coupons-note__icon svg {
  width: 17px;
}

.coupons-note > div:nth-child(2) {
  flex: 1;
}

.coupons-note strong {
  color: var(--ink);
  font-size: 10px;
}

.coupons-note p {
  margin-top: 2px;
  color: var(--muted);
  font-size: 8px;
  line-height: 1.7;
}

.coupons-note > button {
  flex: 0 0 auto;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--terracotta);
  font-size: 9px;
  cursor: pointer;
}

.coupon-dialog__merchant {
  display: flex;
  align-items: center;
  gap: 9px;
}

.coupon-dialog__icon {
  display: grid;
  width: 35px;
  height: 35px;
  place-items: center;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest);
}

.coupon-dialog__icon svg {
  width: 16px;
}

.coupon-dialog__merchant div {
  display: flex;
  flex-direction: column;
}

.coupon-dialog__merchant strong {
  color: var(--ink);
  font-size: 11px;
}

.coupon-dialog__merchant small {
  color: var(--muted);
  font-size: 8px;
}

.coupon-dialog__code {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  margin-top: 20px;
  padding: 22px;
  border: 1px dashed var(--gold);
  border-radius: 14px;
  background: var(--gold-soft);
}

.coupon-dialog__code span {
  color: #8e6b2c;
  font-size: 8px;
}

.coupon-dialog__code strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 25px;
  font-weight: 500;
  letter-spacing: 0.06em;
}

.coupon-dialog__code button {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--terracotta);
  font-size: 8px;
  cursor: pointer;
}

.coupon-dialog__code button svg {
  width: 11px;
}

.coupon-dialog__meta {
  display: flex;
  justify-content: space-between;
  margin-top: 15px;
  color: var(--muted);
  font-size: 8px;
}

.coupon-dialog__hint {
  margin-top: 14px;
  color: var(--line-dark);
  font-size: 8px;
  text-align: center;
}

@media (max-width: 850px) {
  .coupon-grid {
    grid-template-columns: 1fr;
  }
  .coupon-summary {
    grid-template-columns: repeat(3, 1fr);
  }
  .coupon-summary > button {
    grid-column: span 3;
    padding: 11px;
  }
}

@media (max-width: 768px) {
  .coupons-header {
    padding: 45px 0 42px;
  }
  .coupons-header__inner,
  .coupons-content {
    width: calc(100% - 32px);
  }
  .coupons-header__ticket {
    display: none;
  }
  .coupons-header h1 {
    font-size: 38px;
  }
  .coupons-content {
    padding: 18px 0 calc(var(--mobile-tab-height) + 45px);
  }
  .coupon-summary {
    gap: 10px;
    padding: 15px;
  }
  .coupon-summary strong {
    font-size: 23px;
  }
  .coupon-summary > div {
    border-right: 0;
  }
  .coupons-toolbar {
    display: block;
    margin-top: 21px;
  }
  .coupon-tabs {
    width: fit-content;
  }
  .coupon-status {
    margin-top: 12px;
  }
  .coupon-grid {
    gap: 12px;
  }
  .coupon-card__visual {
    width: 34%;
    min-height: 175px;
  }
  .coupon-card__discount {
    font-size: 21px;
  }
  .coupon-card__body {
    padding: 14px;
  }
  .coupon-card h3 {
    font-size: 17px;
  }
  .coupons-note {
    align-items: flex-start;
    padding: 15px;
  }
  .coupons-note > button {
    display: none;
  }
}
</style>
