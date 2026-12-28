<script setup>
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Check, Star, ArrowRight, CreditCard, Lock, Present } from '@element-plus/icons-vue'
import PageLoader from '@/components/PageLoader.vue'
import { couponsApi } from '@/api/coupons'
import { formatDate } from '@/utils/format'

const router = useRouter()
const plans = ref([])
const membership = ref(null)
const loading = ref(true)
const payOpen = ref(false)
const selectedPlan = ref(null)
const paying = ref(false)
const paid = ref(false)
const order = ref(null)

const benefits = [
  { icon: '✎', title: '自定义路线', text: '每月 3 次，用腾讯地图亲手规划' },
  { icon: '∞', title: '不限次发起组队', text: '不再受信用契约金次数限制' },
  { icon: '✦', title: '专属推荐权重', text: '你的兴趣会被更认真地对待' },
  { icon: '◒', title: '每月商家好券', text: '沿途咖啡与面包的小惊喜' },
  { icon: '◎', title: '路线海报去水印', text: '把走过的路收藏得更好看' }
]

async function loadData() {
  loading.value = true
  try {
    const [planData, membershipData] = await Promise.all([couponsApi.plans(), couponsApi.myMembership()])
    plans.value = planData || []
    membership.value = membershipData || null
  } catch (error) {
    ElMessage.error(error.message || '会员信息加载失败')
  } finally {
    loading.value = false
  }
}

function choosePlan(plan) {
  selectedPlan.value = plan
  paid.value = false
  order.value = null
  payOpen.value = true
}

async function pay() {
  paying.value = true
  try {
    order.value = await couponsApi.createOrder(selectedPlan.value.id)
    paid.value = true
    membership.value = {
      active: true,
      name: selectedPlan.value.name,
      expireAt: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10)
    }
    ElMessage.success('模拟支付成功，会员权益已生效')
  } catch (error) {
    ElMessage.error(error.message || '支付失败')
  } finally {
    paying.value = false
  }
}

function closePay() {
  payOpen.value = false
  if (paid.value) loadData()
}

onMounted(loadData)
</script>

<template>
  <div class="membership-page">
    <header class="membership-hero">
      <div class="membership-hero__inner">
        <span class="eyebrow">Xiang You membership</span>
        <h1 class="display-title">把更多周末，<br /><em>交给城市。</em></h1>
        <p>会员不是更快的通行证，而是让每一次出门都更从容一点。</p>
        <div v-if="membership?.active" class="membership-status">
          <span><Star /></span>
          <div><small>当前会员</small><strong>{{ membership.name }}</strong></div>
          <em>有效期至 {{ membership.expireAt }}</em>
        </div>
        <button class="membership-custom-btn" @click="router.push('/routes/custom')">✎ VIP 专属 · 自定义 CityWalk 路线 →</button>
      </div>
      <div class="membership-hero__rings">
        <span></span><span></span><span></span>
        <strong>VIP</strong>
        <small>WALK<br />SLOWER</small>
      </div>
    </header>

    <div class="membership-content">
      <PageLoader v-if="loading" :count="3" />
      <template v-else>
        <div class="membership-intro">
          <span class="eyebrow">Choose your pace</span>
          <h2>选择一种漫步节奏</h2>
          <p>所有套餐均为本地模拟支付，不会产生真实扣款。</p>
        </div>
        <div class="plans-grid">
          <article
            v-for="plan in plans"
            :key="plan.id"
            class="plan-card"
            :class="{ 'is-recommended': plan.recommended }"
          >
            <span v-if="plan.recommended" class="plan-card__ribbon">最受欢迎</span>
            <div class="plan-card__head">
              <span class="plan-card__duration">{{ plan.duration }}</span>
              <h3>{{ plan.name }}</h3>
              <p>{{ plan.subtitle }}</p>
            </div>
            <div class="plan-card__price">
              <span>¥</span><strong>{{ plan.price }}</strong>
              <del>¥{{ plan.originalPrice }}</del>
            </div>
            <div class="plan-card__benefits">
              <div v-for="benefit in plan.benefits" :key="benefit"><Check />{{ benefit }}</div>
            </div>
            <button class="btn" :class="plan.recommended ? 'btn--accent' : 'btn--ghost'" @click="choosePlan(plan)">
              {{ membership?.active ? '选择续费' : '选择这个套餐' }}
            </button>
            <span class="plan-card__auto">模拟支付 · 随时可退</span>
          </article>
        </div>

        <section class="member-benefits">
          <div class="member-benefits__intro">
            <span class="eyebrow">Member perks</span>
            <h2>会员的五个小特权</h2>
            <p>不改变你看城市的方式，只是把路上的阻碍收起来。</p>
          </div>
          <div class="benefits-grid">
            <div v-for="benefit in benefits" :key="benefit.title" class="benefit-card">
              <span class="benefit-card__icon">{{ benefit.icon }}</span>
              <strong>{{ benefit.title }}</strong>
              <p>{{ benefit.text }}</p>
            </div>
          </div>
        </section>

        <section class="membership-faq">
          <div class="membership-faq__title"><h2>关于会员</h2><p>还有一点小问题？</p></div>
          <div class="faq-item"><strong>会员会自动续费吗？</strong><p>不会。当前为模拟支付，有效期结束后需手动再次购买。</p></div>
          <div class="faq-item"><strong>已有会员再购买会怎样？</strong><p>演示环境下会更新当前套餐与到期时间，不叠加真实计费。</p></div>
          <div class="faq-item"><strong>VIP 会员真的不限次组队吗？</strong><p>是的。正常规则下发起组队会冻结 10 信用分，VIP 会员不受次数限制，但仍需遵守社区约定。</p></div>
        </section>

        <div class="membership-footer">
          <Present />
          <p>会员权益最终解释权归巷游所有。演示环境所有支付均为模拟。</p>
          <button class="text-link" @click="router.push('/coupons')">去我的券包 →</button>
        </div>
      </template>
    </div>

    <el-dialog v-model="payOpen" :title="paid ? '支付成功' : '确认购买'" width="440px" @close="closePay">
      <template v-if="!paid">
        <div class="pay-dialog">
          <div class="pay-dialog__plan">
            <div><span>巷游会员</span><strong>{{ selectedPlan?.name }}</strong><small>{{ selectedPlan?.duration }} · 有效期立即生效</small></div>
            <div class="pay-dialog__price">¥{{ selectedPlan?.price }}</div>
          </div>
          <div class="pay-dialog__method"><CreditCard /><span>模拟支付（本地演示）</span><i>已选择</i></div>
          <div class="pay-dialog__secure"><Lock /> 演示环境不会调用微信支付，也不会产生真实扣款</div>
        </div>
      </template>
      <div v-else class="pay-success">
        <div class="pay-success__icon"><Check /></div>
        <h3>{{ selectedPlan?.name }} 已生效</h3>
        <p>从今天起，多留一点时间给城市。</p>
        <div class="pay-success__meta">
          <span>订单号</span><strong>{{ order?.orderId }}</strong>
          <span>金额</span><strong>¥{{ order?.amount }}</strong>
        </div>
      </div>
      <template #footer>
        <template v-if="!paid">
          <button class="btn btn--ghost btn--sm" @click="payOpen = false">取消</button>
          <button class="btn btn--accent btn--sm" :disabled="paying" @click="pay">{{ paying ? '支付中…' : '确认模拟支付' }}</button>
        </template>
        <button v-else class="btn btn--accent btn--sm" @click="closePay">开始漫步 <ArrowRight /></button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.membership-page {
  min-height: 100vh;
}

.membership-hero {
  position: relative;
  overflow: hidden;
  padding: 74px 0 62px;
  background:
    radial-gradient(circle at 78% 35%, rgba(201, 167, 93, 0.22), transparent 25%),
    var(--forest);
  color: var(--ivory);
}

.membership-hero__inner {
  position: relative;
  z-index: 2;
  width: min(var(--content), calc(100% - 64px));
  margin: 0 auto;
}

.membership-hero .eyebrow {
  color: var(--gold);
}

.membership-hero h1 {
  margin-top: 13px;
  color: var(--ivory);
  font-size: clamp(42px, 5vw, 64px);
}

.membership-hero h1 em {
  color: #e7c78e;
  font-style: normal;
}

.membership-hero__inner > p {
  margin-top: 13px;
  color: rgba(247, 243, 232, 0.5);
  font-size: 12px;
}

.membership-status {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-top: 25px;
  padding: 10px 15px;
  border: 1px solid rgba(201, 167, 93, 0.38);
  border-radius: 999px;
  background: rgba(247, 243, 232, 0.08);
  backdrop-filter: blur(8px);
}

.membership-status > span {
  display: grid;
  width: 25px;
  height: 25px;
  place-items: center;
  border-radius: 50%;
  background: var(--gold);
  color: var(--forest-deep);
}

.membership-status > span svg {
  width: 12px;
}

.membership-status div {
  display: flex;
  flex-direction: column;
}

.membership-status small {
  color: rgba(247, 243, 232, 0.4);
  font-size: 7px;
}

.membership-status strong {
  color: var(--ivory);
  font-size: 10px;
}

.membership-status em {
  padding-left: 10px;
  border-left: 1px solid rgba(247, 243, 232, 0.17);
  color: var(--gold);
  font-size: 8px;
  font-style: normal;
}

.membership-hero__rings {
  position: absolute;
  top: 50%;
  right: 10%;
  width: 290px;
  height: 290px;
  transform: translateY(-50%);
}

.membership-hero__rings span {
  position: absolute;
  inset: 0;
  border: 1px solid rgba(247, 243, 232, 0.12);
  border-radius: 50%;
}

.membership-hero__rings span:nth-child(2) {
  inset: 35px;
  border-style: dashed;
}

.membership-hero__rings span:nth-child(3) {
  inset: 72px;
}

.membership-hero__rings strong {
  position: absolute;
  top: 50%;
  left: 50%;
  color: rgba(247, 243, 232, 0.09);
  font-family: var(--font-display);
  font-size: 90px;
  font-style: italic;
  letter-spacing: 0.06em;
  transform: translate(-50%, -50%);
}

.membership-hero__rings small {
  position: absolute;
  right: 25px;
  bottom: 43px;
  color: rgba(201, 167, 93, 0.6);
  font-size: 7px;
  letter-spacing: 0.2em;
  line-height: 1.5;
}

.membership-content {
  width: min(1050px, calc(100% - 64px));
  margin: 0 auto;
  padding: 43px 0 100px;
}

.membership-intro {
  text-align: center;
}

.membership-intro h2 {
  margin-top: 6px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 35px;
  font-weight: 600;
}

.membership-intro p {
  margin-top: 5px;
  color: var(--muted);
  font-size: 10px;
}

.plans-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 17px;
  margin-top: 29px;
}

.plan-card {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 28px 25px 23px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--paper);
  box-shadow: var(--shadow-1);
  transition: transform 0.3s var(--ease), box-shadow 0.3s ease;
}

.plan-card:hover {
  box-shadow: var(--shadow-2);
  transform: translateY(-4px);
}

.plan-card.is-recommended {
  border-color: var(--forest);
  background:
    radial-gradient(circle at 100% 0, rgba(201, 167, 93, 0.17), transparent 32%),
    var(--paper);
  box-shadow: var(--shadow-2);
}

.plan-card__ribbon {
  position: absolute;
  top: 13px;
  right: 13px;
  padding: 3px 8px;
  border-radius: 99px;
  background: var(--terracotta);
  color: #fff8f2;
  font-size: 7px;
}

.plan-card__duration {
  color: var(--terracotta);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.09em;
}

.plan-card__head h3 {
  margin-top: 9px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
}

.plan-card__head p {
  min-height: 34px;
  margin-top: 4px;
  color: var(--muted);
  font-size: 9px;
  line-height: 1.7;
}

.plan-card__price {
  display: flex;
  align-items: baseline;
  margin-top: 17px;
  padding-top: 15px;
  border-top: 1px dashed var(--line);
}

.plan-card__price > span {
  margin-right: 2px;
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 14px;
}

.plan-card__price strong {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 41px;
  font-weight: 500;
  line-height: 1;
}

.plan-card__price del {
  margin-left: 7px;
  color: var(--line-dark);
  font-size: 9px;
}

.plan-card__benefits {
  display: flex;
  min-height: 130px;
  flex-direction: column;
  gap: 8px;
  margin: 17px 0 21px;
}

.plan-card__benefits div {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--ink-soft);
  font-size: 9px;
}

.plan-card__benefits svg {
  width: 12px;
  color: var(--success);
}

.plan-card .btn {
  justify-content: center;
}

.plan-card__auto {
  margin-top: 9px;
  color: var(--line-dark);
  font-size: 7px;
  text-align: center;
}

.member-benefits {
  margin-top: 65px;
  padding: 38px;
  border-radius: var(--radius-lg);
  background: var(--ivory-deep);
}

.member-benefits__intro {
  text-align: center;
}

.member-benefits__intro h2 {
  margin-top: 5px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 31px;
  font-weight: 600;
}

.member-benefits__intro p {
  margin-top: 4px;
  color: var(--muted);
  font-size: 9px;
}

.benefits-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-top: 27px;
}

.benefit-card {
  padding: 17px;
  border: 1px solid rgba(210, 200, 181, 0.5);
  border-radius: 14px;
  background: rgba(255, 253, 247, 0.68);
}

.benefit-card__icon {
  display: grid;
  width: 32px;
  height: 32px;
  place-items: center;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest);
  font-family: var(--font-display);
  font-size: 16px;
}

.benefit-card strong {
  display: block;
  margin-top: 11px;
  color: var(--forest-deep);
  font-size: 10px;
}

.benefit-card p {
  margin-top: 3px;
  color: var(--muted);
  font-size: 8px;
  line-height: 1.7;
}

.membership-faq {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 25px;
  margin-top: 58px;
}

.membership-faq__title h2 {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 600;
}

.membership-faq__title p {
  margin-top: 3px;
  color: var(--muted);
  font-size: 9px;
}

.faq-item {
  padding: 13px 0;
  border-bottom: 1px dashed var(--line);
}

.faq-item strong {
  color: var(--ink);
  font-size: 10px;
}

.faq-item p {
  margin-top: 4px;
  color: var(--muted);
  font-size: 9px;
  line-height: 1.8;
}

.membership-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 44px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
  color: var(--line-dark);
  font-size: 8px;
}

.membership-footer svg {
  width: 13px;
  color: var(--gold);
}

.membership-footer p {
  flex: 1;
}

.membership-footer .text-link {
  font-size: 9px;
}

.pay-dialog__plan {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 17px;
  border-radius: 13px;
  background: var(--ivory);
}

.pay-dialog__plan div:first-child {
  display: flex;
  flex-direction: column;
}

.pay-dialog__plan span {
  color: var(--terracotta);
  font-size: 8px;
}

.pay-dialog__plan strong {
  margin-top: 2px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 21px;
  font-weight: 600;
}

.pay-dialog__plan small {
  color: var(--muted);
  font-size: 8px;
}

.pay-dialog__price {
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 29px;
  font-weight: 500;
}

.pay-dialog__method {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 13px;
  padding: 13px;
  border: 1px solid var(--forest);
  border-radius: 11px;
  color: var(--ink);
  font-size: 10px;
}

.pay-dialog__method svg {
  width: 17px;
  color: var(--forest);
}

.pay-dialog__method span {
  flex: 1;
}

.pay-dialog__method i {
  color: var(--success);
  font-size: 8px;
  font-style: normal;
}

.pay-dialog__secure {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 13px;
  color: var(--line-dark);
  font-size: 8px;
}

.pay-dialog__secure svg {
  width: 12px;
}

.pay-success {
  padding: 15px 0;
  text-align: center;
}

.pay-success__icon {
  display: grid;
  width: 62px;
  height: 62px;
  margin: 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest);
}

.pay-success__icon svg {
  width: 27px;
}

.pay-success h3 {
  margin-top: 12px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 24px;
  font-weight: 600;
}

.pay-success p {
  margin-top: 4px;
  color: var(--muted);
  font-size: 10px;
}

.pay-success__meta {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 6px 20px;
  margin-top: 19px;
  padding: 13px;
  border-radius: 10px;
  background: var(--ivory);
  text-align: left;
  font-size: 8px;
}

.pay-success__meta span {
  color: var(--muted);
}

.pay-success__meta strong {
  color: var(--ink);
  font-weight: 500;
  text-align: right;
}

@media (max-width: 850px) {
  .plans-grid {
    gap: 10px;
  }
  .plans-grid .plan-card {
    padding: 22px 16px 19px;
  }
  .plan-card__head h3 {
    font-size: 23px;
  }
  .plan-card__price strong {
    font-size: 33px;
  }
  .plan-card__benefits div {
    align-items: flex-start;
    line-height: 1.5;
  }
  .benefits-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 768px) {
  .membership-hero {
    padding: 47px 0 45px;
  }
  .membership-hero__inner,
  .membership-content {
    width: calc(100% - 32px);
  }
  .membership-hero h1 {
    font-size: 39px;
  }
  .membership-hero__rings {
    display: none;
  }
  .membership-status {
    flex-wrap: wrap;
    border-radius: 13px;
  }
  .membership-status em {
    width: 100%;
    padding-left: 0;
    border-left: 0;
  }
  .membership-content {
    padding: 28px 0 calc(var(--mobile-tab-height) + 45px);
  }
  .plans-grid {
    grid-template-columns: 1fr;
    margin-top: 22px;
  }
  .plans-grid .plan-card {
    padding: 23px;
  }
  .plan-card__benefits {
    min-height: 0;
  }
  .member-benefits {
    margin-top: 37px;
    padding: 24px 18px;
  }
  .member-benefits__intro h2 {
    font-size: 27px;
  }
  .benefits-grid {
    margin-top: 19px;
  }
  .membership-faq {
    display: block;
    margin-top: 36px;
  }
  .faq-item:first-of-type {
    margin-top: 15px;
  }
  .membership-footer {
    flex-wrap: wrap;
  }
  .membership-footer p {
    flex-basis: calc(100% - 21px);
  }
  .membership-footer .text-link {
    margin-left: 21px;
  }
}

.membership-custom-btn {
  margin-top: 16px;
  padding: 10px 16px;
  border: 1px solid rgba(214, 179, 106, .55);
  border-radius: 999px;
  background: rgba(255, 249, 232, .08);
  color: #d6b36a;
  font-size: 13px;
  cursor: pointer;
}

.membership-custom-btn:hover {
  background: rgba(255, 249, 232, .16);
}
</style>
