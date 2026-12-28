<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Lock, User, ArrowLeft, DataAnalysis, ArrowRight } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const username = ref('admin')
const password = ref('admin123')
const loading = ref(false)
const showPassword = ref(false)

const demoAccounts = [
  { username: 'admin', password: 'admin123', role: '超级管理员', label: 'ADMIN' },
  { username: 'operator', password: 'operator123', role: '运营专员', label: 'OPERATOR' },
  { username: 'auditor', password: 'auditor123', role: '内容审核员', label: 'AUDITOR' }
]

async function login() {
  if (!username.value || !password.value) {
    ElMessage.warning('请输入账号和密码')
    return
  }
  loading.value = true
  try {
    await auth.loginAdmin(username.value, password.value)
    ElMessage.success('欢迎进入巷游管理后台')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/admin/dashboard'
    router.replace(redirect.startsWith('/admin') ? redirect : '/admin/dashboard')
  } catch (error) {
    ElMessage.error(error.message || '登录失败')
  } finally {
    loading.value = false
  }
}

function useAccount(account) {
  username.value = account.username
  password.value = account.password
}
</script>

<template>
  <div class="admin-login-page">
    <div class="admin-login-visual">
      <div class="admin-login-visual__grain"></div>
      <RouterLink to="/" class="admin-login-brand"><span>巷</span><div><strong>巷游</strong><small>CITYWALK CONTROL ROOM</small></div></RouterLink>
      <div class="admin-login-visual__content">
        <span class="eyebrow">City operations</span>
        <h1>让每一条路，<br /><em>被认真看见。</em></h1>
        <p>用户、内容、路线、商家与数据，城市漫步的每一个环节，在这里汇成一张可被理解的运营地图。</p>
        <div class="admin-login-metrics">
          <div><strong>2,864</strong><span>今日活跃用户</span></div>
          <div><strong>78.4%</strong><span>组队成团率</span></div>
          <div><strong>24.7%</strong><span>推荐转化率</span></div>
        </div>
      </div>
      <div class="admin-login-visual__panel">
        <div class="mini-chart">
          <span>DAU · LAST 7 DAYS</span>
          <svg viewBox="0 0 280 70" preserveAspectRatio="none">
            <path d="M0 55C22 50 36 56 55 43s30-4 49-13 28 10 45-2 30-13 47-19 29 7 43-2 26-4 41-2" fill="none" stroke="#D8B675" stroke-width="2" />
            <path d="M0 55C22 50 36 56 55 43s30-4 49-13 28 10 45-2 30-13 47-19 29 7 43-2 26-4 41-2V70H0Z" fill="url(#login-grad)" opacity=".3" />
            <defs><linearGradient id="login-grad" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#D8B675" /><stop offset="1" stop-color="#D8B675" stop-opacity="0" /></linearGradient></defs>
          </svg>
        </div>
        <div class="mini-spark">
          <DataAnalysis />
          <div><strong>系统运行正常</strong><span>所有核心服务在线</span></div>
          <i></i>
        </div>
      </div>
      <div class="admin-login-visual__foot"><span>HANGZHOU · SHANGHAI</span><span>EST. 2026</span></div>
    </div>

    <div class="admin-login-form-wrap">
      <div class="admin-login-form">
        <div class="admin-login-back-row">
          <button class="admin-login-back" @click="router.push('/')"><ArrowLeft /> 返回用户端</button>
          <RouterLink class="admin-login-merchant-link" to="/merchant/login">商家端入口 →</RouterLink>
        </div>
        <div class="admin-login-form__head">
          <span class="admin-login-form__label">ADMIN ACCESS</span>
          <h2>登录管理后台</h2>
          <p>使用管理员账号进入城市运营工作台。</p>
        </div>
        <form @submit.prevent="login">
          <label class="field-label">账号</label>
          <div class="admin-input">
            <User />
            <input v-model="username" autocomplete="username" placeholder="请输入管理员账号" />
          </div>
          <label class="field-label">密码</label>
          <div class="admin-input">
            <Lock />
            <input
              v-model="password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="请输入密码"
            />
            <button type="button" class="admin-input__toggle" @click="showPassword = !showPassword">
              {{ showPassword ? '隐藏' : '显示' }}
            </button>
          </div>
          <div class="admin-login-options"><span>本地演示账号 · 无需验证码</span></div>
          <button class="admin-login-submit" type="submit" :disabled="loading">
            {{ loading ? '正在验证…' : '进入控制台' }} <ArrowRight />
          </button>
        </form>

        <div class="demo-accounts">
          <div class="demo-accounts__head"><span>演示账号</span><i></i></div>
          <button v-for="account in demoAccounts" :key="account.username" @click="useAccount(account)">
            <span class="demo-accounts__role">{{ account.label }}</span>
            <div><strong>{{ account.role }}</strong><small>{{ account.username }} / {{ account.password }}</small></div>
            <span class="demo-accounts__fill">填充</span>
          </button>
        </div>

        <p class="admin-login-copyright">© 2026 巷游 CityWalk · 本系统仅用于本地毕业设计演示</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.admin-login-page {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(520px, 1.02fr) minmax(480px, 0.98fr);
  background: #f4f0e6;
}

.admin-login-visual {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(circle at 18% 24%, rgba(201, 167, 93, 0.17), transparent 28%),
    radial-gradient(circle at 90% 85%, rgba(95, 136, 116, 0.26), transparent 30%),
    #15382c;
  color: var(--ivory);
}

.admin-login-visual::before {
  position: absolute;
  top: 46%;
  left: -180px;
  width: 680px;
  height: 680px;
  border: 1px solid rgba(247, 243, 232, 0.06);
  border-radius: 50%;
  content: '';
}

.admin-login-visual::after {
  position: absolute;
  right: -90px;
  bottom: -220px;
  width: 520px;
  height: 520px;
  border: 1px dashed rgba(247, 243, 232, 0.06);
  border-radius: 50%;
  content: '';
}

.admin-login-visual__grain {
  position: absolute;
  inset: 0;
  opacity: 0.3;
  background-image: url("data:image/svg+xml,%3Csvg width='90' height='90' viewBox='0 0 90 90' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.08'/%3E%3C/svg%3E");
}

.admin-login-brand {
  position: absolute;
  z-index: 2;
  top: 40px;
  left: 48px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.admin-login-brand > span {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border: 1px solid rgba(247, 243, 232, 0.4);
  border-radius: 50%;
  font-family: var(--font-display);
  font-size: 22px;
}

.admin-login-brand div {
  display: flex;
  flex-direction: column;
}

.admin-login-brand strong {
  font-family: var(--font-display);
  font-size: 23px;
  letter-spacing: 0.2em;
}

.admin-login-brand small {
  color: rgba(247, 243, 232, 0.55);
  font-size: 13px;
  letter-spacing: 0.18em;
}

.admin-login-visual__content {
  position: relative;
  z-index: 2;
  padding: 156px 72px 0;
}

.admin-login-visual__content .eyebrow {
  color: #cdb278;
}

.admin-login-visual__content h1 {
  margin-top: 16px;
  font-family: var(--font-display);
  font-size: clamp(46px, 4.8vw, 68px);
  font-weight: 500;
  line-height: 1.35;
}

.admin-login-visual__content h1 em {
  color: #e3c387;
  font-style: normal;
}

.admin-login-visual__content > p {
  max-width: 480px;
  margin-top: 18px;
  color: rgba(247, 243, 232, 0.62);
  font-size: 15px;
  line-height: 2;
}

.admin-login-metrics {
  display: flex;
  gap: 42px;
  margin-top: 45px;
}

.admin-login-metrics div {
  display: flex;
  flex-direction: column;
}

.admin-login-metrics strong {
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 36px;
  font-weight: 500;
}

.admin-login-metrics span {
  color: rgba(247, 243, 232, 0.55);
  font-size: 15px;
}

.admin-login-visual__panel {
  position: absolute;
  z-index: 2;
  right: 70px;
  bottom: 70px;
  left: 70px;
  display: flex;
  align-items: flex-end;
  gap: 25px;
  padding-top: 20px;
  border-top: 1px solid rgba(247, 243, 232, 0.12);
}

.mini-chart {
  flex: 1;
}

.mini-chart span {
  color: rgba(247, 243, 232, 0.55);
  font-size: 13px;
  letter-spacing: 0.12em;
}

.mini-chart svg {
  width: 100%;
  height: 55px;
  margin-top: 7px;
}

.mini-spark {
  display: flex;
  width: 230px;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border: 1px solid rgba(247, 243, 232, 0.12);
  border-radius: 9px;
  background: rgba(247, 243, 232, 0.04);
}

.mini-spark > svg {
  width: 17px;
  color: #d4b473;
}

.mini-spark div {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.mini-spark strong {
  font-size: 16px;
}

.mini-spark span {
  color: rgba(247, 243, 232, 0.5);
  font-size: 14px;
}

.mini-spark i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #6fa47f;
  box-shadow: 0 0 0 3px rgba(111, 164, 127, 0.12);
}

.admin-login-visual__foot {
  position: absolute;
  z-index: 2;
  right: 45px;
  bottom: 27px;
  left: 45px;
  display: flex;
  justify-content: space-between;
  color: rgba(247, 243, 232, 0.55);
  font-size: 14px;
  letter-spacing: 0.18em;
}

.admin-login-form-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 50px 6%;
}

.admin-login-form {
  width: min(440px, 100%);
}

.admin-login-back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 14px;
  cursor: pointer;
}

.admin-login-back:hover {
  color: var(--forest);
}

.admin-login-back svg {
  width: 11px;
}

.admin-login-back-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.admin-login-merchant-link {
  color: var(--terracotta);
  font-size: 16px;
}

.admin-login-form__head {
  margin-top: 40px;
}

.admin-login-form__label {
  color: #8f682c;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.2em;
}

.admin-login-form__head h2 {
  margin-top: 8px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 44px;
  font-weight: 600;
  line-height: 1.25;
}

.admin-login-form__head p {
  margin-top: 7px;
  color: var(--muted);
  font-size: 15px;
}

.admin-login-form form {
  margin-top: 27px;
}

.admin-login-form .field-label {
  margin-top: 15px;
  margin-bottom: 6px;
  color: var(--ink-soft);
  font-size: 16px;
}

.admin-input {
  display: flex;
  height: 54px;
  align-items: center;
  gap: 10px;
  padding: 0 16px;
  border: 1px solid #ddd5c7;
  border-radius: 10px;
  background: var(--paper);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.admin-input:focus-within {
  border-color: var(--forest-3);
  box-shadow: 0 0 0 3px rgba(31, 78, 61, 0.06);
}

.admin-input > svg {
  width: 18px;
  flex: 0 0 auto;
  color: var(--muted);
}

.admin-input input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--ink);
  font-size: 16px;
}

.admin-input__toggle {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--muted);
  font-size: 15px;
  cursor: pointer;
}

.admin-login-options {
  margin-top: 10px;
  color: #6f7a70;
  font-size: 15px;
}

.admin-login-submit {
  display: flex;
  width: 100%;
  height: 52px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 20px;
  border: 0;
  border-radius: 10px;
  background: var(--forest);
  color: var(--ivory);
  font-size: 16px;
  font-weight: 650;
  cursor: pointer;
  transition: background 0.2s ease, transform 0.2s ease;
}

.admin-login-submit:hover {
  background: var(--forest-2);
  transform: translateY(-1px);
}

.admin-login-submit:disabled {
  opacity: 0.6;
}

.admin-login-submit svg {
  width: 18px;
}

.demo-accounts {
  margin-top: 28px;
}

.demo-accounts__head {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #6f7a70;
  font-size: 15px;
}

.demo-accounts__head i {
  height: 1px;
  flex: 1;
  background: #e0d9cb;
}

.demo-accounts > button {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 10px;
  padding: 11px 0;
  border: 0;
  border-bottom: 1px dashed #e2dbcf;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.demo-accounts > button:hover .demo-accounts__fill {
  color: var(--terracotta);
}

.demo-accounts__role {
  width: 78px;
  padding: 3px 6px;
  border-radius: 4px;
  background: #e8eee8;
  color: var(--forest);
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-align: center;
  flex: 0 0 auto;
}

.demo-accounts > button div {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.demo-accounts > button strong {
  color: var(--ink);
  font-size: 16px;
  font-weight: 600;
}

.demo-accounts > button small {
  color: #6f7a70;
  font-size: 14px;
}

.demo-accounts__fill {
  color: #7c857b;
  font-size: 14px;
}

.admin-login-copyright {
  margin-top: 26px;
  color: #8a8173;
  font-size: 14px;
  line-height: 1.6;
}

@media (max-width: 900px) {
  .admin-login-page {
    display: block;
    background:
      radial-gradient(circle at 100% 0, rgba(201, 167, 93, 0.12), transparent 25%),
      #f4f0e6;
  }
  .admin-login-visual {
    display: none;
  }
  .admin-login-form-wrap {
    min-height: 100vh;
    padding: 35px 24px;
  }
  .admin-login-form {
    width: min(460px, 100%);
  }
  .admin-login-form__head {
    margin-top: 26px;
  }
}
</style>
