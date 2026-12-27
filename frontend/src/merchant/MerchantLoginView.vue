<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowRight, Lock, Shop, User } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const username = ref('luckin')
const password = ref('luckin123')
const loading = ref(false)

async function login() {
  if (!username.value || !password.value) {
    ElMessage.warning('请输入商家账号和密码')
    return
  }
  loading.value = true
  try {
    await auth.loginAdmin(username.value, password.value)
    if (auth.role !== 'MERCHANT') {
      auth.logoutAdmin()
      ElMessage.error('该账号不是商家端账号')
      return
    }
    ElMessage.success('欢迎进入巷游商家端')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/merchant/dashboard'
    router.replace(redirect.startsWith('/merchant') ? redirect : '/merchant/dashboard')
  } catch (error) {
    ElMessage.error(error.message || '登录失败')
  } finally {
    loading.value = false
  }
}

function fillDemo() {
  username.value = 'luckin'
  password.value = 'luckin123'
}
</script>

<template>
  <div class="merchant-login">
    <div class="merchant-login__visual">
      <RouterLink to="/" class="merchant-login__brand"><span>巷</span><strong>巷游 · 商家端</strong></RouterLink>
      <div class="merchant-login__copy">
        <span class="eyebrow">MERCHANT PARTNER</span>
        <h1>把好店，<br />放在散步的<em>必经之路</em>。</h1>
        <p>管理优惠券模板、设置小程序跳转、查看核销与结算 —— 巷游商家端。</p>
      </div>
      <div class="merchant-login__tips">
        <span>券模板</span><span>附近弹窗</span><span>核销结算</span>
      </div>
    </div>
    <div class="merchant-login__panel">
      <div class="merchant-login__form">
        <button class="merchant-login__back" @click="router.push('/login')"><ArrowLeft /> 返回用户端</button>
        <span class="eyebrow">MERCHANT PORTAL</span>
        <h2>登录商家端</h2>
        <p class="merchant-login__desc">使用合作商家账号管理你的优惠券与门店权益。</p>
        <form @submit.prevent="login">
          <label class="merchant-field-label">商家账号</label>
          <div class="merchant-input"><User /><input v-model="username" placeholder="请输入商家账号" autocomplete="username" /></div>
          <label class="merchant-field-label">密码</label>
          <div class="merchant-input"><Lock /><input v-model="password" type="password" placeholder="请输入密码" autocomplete="current-password" /></div>
          <button class="merchant-submit" type="submit" :disabled="loading">{{ loading ? '正在验证…' : '进入商家工作台' }} <ArrowRight /></button>
        </form>
        <button class="merchant-demo" @click="fillDemo"><Shop /> 演示商家账号：luckin / luckin123 <span>一键填充</span></button>
        <div class="merchant-login__links"><RouterLink to="/admin/login">管理后台登录 →</RouterLink><RouterLink to="/">返回首页 →</RouterLink></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.merchant-login { display: grid; min-height: 100vh; grid-template-columns: 1.05fr 0.95fr; background: var(--ivory); }
.merchant-login__visual { position: relative; display: flex; flex-direction: column; justify-content: center; padding: 70px; background: radial-gradient(circle at 85% 15%, rgba(201,167,93,.22), transparent 32%), linear-gradient(145deg, #123229, #1f4e3d); color: var(--ivory); }
.merchant-login__brand { position: absolute; top: 38px; left: 46px; display: flex; align-items: center; gap: 10px; color: var(--ivory); font-family: var(--font-display); font-size: 18px; }
.merchant-login__brand span { display: grid; width: 40px; height: 40px; place-items: center; border: 1px solid rgba(247,243,232,.4); border-radius: 50%; }
.merchant-login__copy { max-width: 560px; }
.merchant-login__copy .eyebrow { color: var(--gold); letter-spacing: .2em; font-size: 11px; }
.merchant-login__copy h1 { margin: 18px 0 20px; font-family: var(--font-display); font-size: 52px; line-height: 1.25; font-weight: 600; }
.merchant-login__copy h1 em { color: var(--gold); font-style: normal; }
.merchant-login__copy p { color: rgba(247,243,232,.72); font-size: 15px; line-height: 1.9; }
.merchant-login__tips { display: flex; gap: 12px; margin-top: 34px; }
.merchant-login__tips span { padding: 8px 18px; border: 1px solid rgba(247,243,232,.28); border-radius: 999px; font-size: 12px; }
.merchant-login__panel { display: flex; align-items: center; justify-content: center; padding: 42px; }
.merchant-login__form { width: min(400px, 100%); }
.merchant-login__back { display: inline-flex; align-items: center; gap: 5px; margin-bottom: 34px; padding: 0; border: 0; background: transparent; color: var(--muted); font-size: 12px; cursor: pointer; }
.merchant-login__back svg { width: 12px; }
.merchant-login__form .eyebrow { color: var(--terracotta); font-size: 11px; letter-spacing: .18em; }
.merchant-login__form h2 { margin: 10px 0 6px; font-family: var(--font-display); font-size: 34px; color: var(--forest-deep); }
.merchant-login__desc { margin: 0 0 28px; color: var(--muted); font-size: 13px; }
.merchant-field-label { display: block; margin: 16px 0 7px; color: var(--ink-soft); font-size: 12px; }
.merchant-input { display: flex; align-items: center; gap: 8px; height: 44px; padding: 0 14px; border: 1px solid var(--line-dark); border-radius: 12px; background: var(--paper); }
.merchant-input svg { width: 15px; color: var(--muted); }
.merchant-input input { flex: 1; border: 0; outline: 0; background: transparent; font-size: 14px; color: var(--ink); }
.merchant-submit { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 46px; margin-top: 26px; border-radius: 999px; background: var(--forest); color: var(--ivory); font-size: 14px; font-weight: 600; }
.merchant-submit svg { width: 15px; }
.merchant-submit:disabled { opacity: .6; }
.merchant-demo { display: flex; align-items: center; gap: 8px; width: 100%; margin-top: 18px; padding: 12px 14px; border: 1px dashed var(--gold); border-radius: 12px; background: var(--gold-soft); color: var(--ink); font-size: 12px; text-align: left; }
.merchant-demo svg { width: 14px; }
.merchant-demo span { margin-left: auto; color: var(--terracotta); }
.merchant-login__links { display: flex; justify-content: space-between; margin-top: 26px; font-size: 12px; color: var(--forest-3); }
@media (max-width: 800px) { .merchant-login { grid-template-columns: 1fr; } .merchant-login__visual { display: none; } }
</style>
