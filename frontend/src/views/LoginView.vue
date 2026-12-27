<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowRight, ChatDotRound, Compass, User, UserFilled, Lock } from '@element-plus/icons-vue'
import SmartImage from '@/components/SmartImage.vue'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const activeRole = ref('')
const nickname = ref('')

const roleCards = [
  {
    role: 'USER',
    title: '作为漫游者进入',
    subtitle: '发现路线、记录足迹、认识同路的人',
    icon: User,
    note: '本地一键登录'
  },
  {
    role: 'LEADER',
    title: '作为领队进入',
    subtitle: '发起队伍、带领同行、积累信用',
    icon: UserFilled,
    note: '领队演示账号'
  }
]

async function login(role) {
  activeRole.value = role
  try {
    await auth.loginDev(role, nickname.value)
    ElMessage.success(role === 'LEADER' ? '已作为领队登录' : '欢迎回来，城市漫游者')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    router.replace(redirect.startsWith('/') ? redirect : '/')
  } catch (error) {
    ElMessage.error(error.message || '登录失败，请稍后重试')
  } finally {
    activeRole.value = ''
  }
}

function wechatLogin() {
  ElMessage.info('微信登录占位：接入 AppID 与后端 OpenID 后启用')
}

function backHome() {
  router.push('/')
}
</script>

<template>
  <div class="login-page">
    <div class="login-visual">
      <div class="login-visual__image login-visual__image--main">
        <SmartImage src="/covers/westlake.svg" alt="西湖晨雾" seed="login-main" />
      </div>
      <div class="login-visual__image login-visual__image--small">
        <SmartImage src="/covers/wukang.svg" alt="武康路" seed="login-small" />
      </div>
      <div class="login-visual__shade"></div>
      <div class="login-visual__top">
        <RouterLink to="/" class="login-brand">
          <span>巷</span>
          <div><strong>巷游</strong><small>CITYWALK</small></div>
        </RouterLink>
        <button class="login-back" @click="backHome"><ArrowLeft /> 回到首页</button>
      </div>
      <div class="login-visual__quote">
        <span class="eyebrow">A note from the city</span>
        <h2>“城市不是一张地图，<br />是你走过的每一个下午。”</h2>
        <p>—— 巷游 · 城市散步手记</p>
      </div>
      <div class="login-visual__stats">
        <div><strong>26</strong><span>条精选路线</span></div>
        <div><strong>12k</strong><span>位城市同行者</span></div>
        <div><strong>4.9</strong><span>平均漫游评分</span></div>
      </div>
      <span class="login-visual__bigword">WALK</span>
    </div>

    <div class="login-panel">
      <div class="login-panel__inner">
        <div class="login-panel__head">
          <span class="eyebrow">Welcome to Xiang You</span>
          <h1>先去走一段路，<br /><em>再回来讲故事。</em></h1>
          <p>登录后收藏路线、发起组队、记录打卡，让每一次出门都有迹可循。</p>
        </div>

        <div class="login-nickname">
          <label class="field-label">给自己取个散步昵称（可选）</label>
          <input v-model="nickname" class="form-control" placeholder="例如：林小满" maxlength="20" />
        </div>

        <div class="role-cards">
          <button
            v-for="card in roleCards"
            :key="card.role"
            class="role-card"
            :class="{ 'is-loading': activeRole === card.role }"
            :disabled="Boolean(activeRole)"
            @click="login(card.role)"
          >
            <span class="role-card__icon"><component :is="card.icon" /></span>
            <div class="role-card__text">
              <span class="role-card__note">{{ card.note }}</span>
              <strong>{{ card.title }}</strong>
              <small>{{ card.subtitle }}</small>
            </div>
            <span class="role-card__arrow"><ArrowRight /></span>
          </button>
        </div>

        <div class="login-divider"><span>或</span></div>

        <button class="wechat-btn" @click="wechatLogin">
          <span class="wechat-btn__icon"><ChatDotRound /></span>
          <span><strong>微信一键登录</strong><small>占位入口 · 接入后自动获取微信身份</small></span>
        </button>

        <div class="login-tips">
          <div><span>01</span><p>本地演示账号，无需密码即可进入</p></div>
          <div><span>02</span><p>登录状态会保存在浏览器，便于演示</p></div>
        </div>

        <div class="login-panel__footer">
          <span><Lock /> 安全、轻量、本地优先</span>
          <span class="login-panel__links">
            <RouterLink to="/merchant/login">商家端入口 →</RouterLink>
            <RouterLink to="/admin/login">管理后台 →</RouterLink>
          </span>
        </div>
      </div>
      <div class="login-panel__corner">
        <Compass />
        <small>在城市褶皱里<br />走出一条自己的路</small>
      </div>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  display: grid;
  min-height: 100vh;
  grid-template-columns: minmax(420px, 0.95fr) minmax(500px, 1.05fr);
  background: var(--ivory);
}

.login-visual {
  position: relative;
  overflow: hidden;
  margin: 18px;
  border-radius: 28px;
  background: var(--forest-deep);
}

.login-visual__image {
  position: absolute;
  overflow: hidden;
}

.login-visual__image--main {
  inset: 0;
}

.login-visual__image--main :deep(.smart-image),
.login-visual__image--main :deep(img) {
  width: 100%;
  height: 100%;
}

.login-visual__image--small {
  right: 40px;
  bottom: 130px;
  width: 200px;
  height: 150px;
  border: 4px solid rgba(247, 243, 232, 0.3);
  border-radius: 14px;
  transform: rotate(-5deg);
  box-shadow: var(--shadow-3);
}

.login-visual__image--small :deep(.smart-image),
.login-visual__image--small :deep(img) {
  height: 100%;
}

.login-visual__shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(8, 28, 20, 0.15), rgba(8, 28, 20, 0.36) 40%, rgba(8, 28, 20, 0.9)),
    linear-gradient(90deg, rgba(8, 28, 20, 0.48), transparent 70%);
}

.login-visual__top {
  position: absolute;
  z-index: 2;
  top: 32px;
  right: 34px;
  left: 34px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ivory);
}

.login-brand > span {
  display: grid;
  width: 39px;
  height: 39px;
  place-items: center;
  border: 1px solid rgba(247, 243, 232, 0.45);
  border-radius: 50%;
  font-family: var(--font-display);
  font-size: 15px;
}

.login-brand div {
  display: flex;
  flex-direction: column;
}

.login-brand strong {
  font-family: var(--font-display);
  font-size: 19px;
  letter-spacing: 0.2em;
}

.login-brand small {
  color: rgba(247, 243, 232, 0.5);
  font-size: 6px;
  letter-spacing: 0.3em;
}

.login-back {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 7px 11px;
  border: 1px solid rgba(247, 243, 232, 0.2);
  border-radius: 999px;
  background: rgba(247, 243, 232, 0.08);
  color: rgba(247, 243, 232, 0.7);
  font-size: 8px;
  cursor: pointer;
  backdrop-filter: blur(8px);
}

.login-back svg {
  width: 11px;
}

.login-visual__quote {
  position: absolute;
  z-index: 2;
  right: 38px;
  bottom: 205px;
  left: 38px;
  color: var(--ivory);
}

.login-visual__quote .eyebrow {
  color: var(--gold);
}

.login-visual__quote h2 {
  margin-top: 13px;
  font-family: var(--font-display);
  font-size: clamp(26px, 2.7vw, 41px);
  font-weight: 500;
  line-height: 1.5;
}

.login-visual__quote p {
  margin-top: 10px;
  color: rgba(247, 243, 232, 0.45);
  font-size: 9px;
}

.login-visual__stats {
  position: absolute;
  z-index: 2;
  right: 38px;
  bottom: 55px;
  left: 38px;
  display: flex;
  gap: 35px;
  padding-top: 20px;
  border-top: 1px solid rgba(247, 243, 232, 0.18);
}

.login-visual__stats div {
  display: flex;
  flex-direction: column;
}

.login-visual__stats strong {
  color: var(--ivory);
  font-family: var(--font-display);
  font-size: 28px;
  font-weight: 500;
}

.login-visual__stats span {
  color: rgba(247, 243, 232, 0.38);
  font-size: 8px;
}

.login-visual__bigword {
  position: absolute;
  z-index: 1;
  top: 12%;
  right: -20px;
  color: rgba(247, 243, 232, 0.045);
  font-family: var(--font-display);
  font-size: 200px;
  font-style: italic;
  line-height: 0.8;
  pointer-events: none;
  writing-mode: vertical-rl;
}

.login-panel {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 55px 8%;
}

.login-panel__inner {
  width: min(440px, 100%);
}

.login-panel__head h1 {
  margin-top: 12px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: clamp(34px, 3.6vw, 47px);
  font-weight: 500;
  line-height: 1.4;
}

.login-panel__head h1 em {
  color: var(--terracotta);
  font-style: normal;
}

.login-panel__head > p {
  margin-top: 12px;
  color: var(--muted);
  font-size: 11px;
  line-height: 1.8;
}

.login-nickname {
  margin-top: 26px;
}

.login-nickname :deep(.form-control) {
  background: var(--paper);
}

.role-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 19px;
}

.role-card {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 13px;
  padding: 17px;
  border: 1px solid var(--line);
  border-radius: 16px;
  background: var(--paper);
  text-align: left;
  cursor: pointer;
  transition: border-color 0.25s ease, transform 0.25s var(--ease), box-shadow 0.25s ease;
}

.role-card:hover {
  border-color: var(--forest);
  box-shadow: var(--shadow-2);
  transform: translateY(-2px);
}

.role-card.is-loading {
  opacity: 0.6;
}

.role-card__icon {
  display: grid;
  width: 45px;
  height: 45px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: var(--forest-soft);
  color: var(--forest);
}

.role-card:last-child .role-card__icon {
  background: var(--terracotta-soft);
  color: var(--terracotta);
}

.role-card__icon svg {
  width: 19px;
}

.role-card__text {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
}

.role-card__note {
  color: var(--terracotta);
  font-size: 7px;
  font-weight: 650;
  letter-spacing: 0.09em;
}

.role-card__text strong {
  margin-top: 2px;
  color: var(--forest-deep);
  font-family: var(--font-display);
  font-size: 18px;
  font-weight: 600;
}

.role-card__text small {
  margin-top: 2px;
  color: var(--muted);
  font-size: 8px;
}

.role-card__arrow {
  display: grid;
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid var(--line);
  border-radius: 50%;
  color: var(--terracotta);
}

.role-card__arrow svg {
  width: 12px;
}

.login-divider {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 17px 0;
  color: var(--line-dark);
  font-size: 8px;
}

.login-divider::before,
.login-divider::after {
  height: 1px;
  flex: 1;
  content: '';
  background: var(--line);
}

.wechat-btn {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 11px;
  padding: 13px 15px;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--paper);
  text-align: left;
  cursor: pointer;
}

.wechat-btn:hover {
  border-color: var(--forest-3);
}

.wechat-btn__icon {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 50%;
  background: #e8f3eb;
  color: #3e8c58;
}

.wechat-btn__icon svg {
  width: 17px;
}

.wechat-btn > span:last-child {
  display: flex;
  flex-direction: column;
}

.wechat-btn strong {
  color: var(--ink);
  font-size: 11px;
}

.wechat-btn small {
  color: var(--muted);
  font-size: 7px;
}

.login-tips {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-top: 20px;
}

.login-tips div {
  display: flex;
  gap: 7px;
  padding: 10px;
  border-radius: 10px;
  background: var(--ivory);
}

.login-tips span {
  color: var(--terracotta);
  font-family: var(--font-display);
  font-size: 12px;
}

.login-tips p {
  color: var(--muted);
  font-size: 8px;
  line-height: 1.7;
}

.login-panel__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 26px;
  color: var(--line-dark);
  font-size: 8px;
}

.login-panel__footer span {
  display: flex;
  align-items: center;
  gap: 4px;
}

.login-panel__footer svg {
  width: 11px;
}

.login-panel__footer a {
  color: var(--forest-3);
}

.login-panel__links {
  display: flex;
  gap: 14px;
}

.login-panel__corner {
  position: absolute;
  right: 34px;
  bottom: 24px;
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--line-dark);
}

.login-panel__corner svg {
  width: 14px;
}

.login-panel__corner small {
  font-family: var(--font-display);
  font-size: 7px;
  line-height: 1.5;
}

@media (max-width: 900px) {
  .login-page {
    display: block;
  }
  .login-visual {
    display: none;
  }
  .login-panel {
    min-height: 100vh;
    padding: 65px 24px 45px;
    background:
      radial-gradient(circle at 90% 5%, rgba(201, 167, 93, 0.15), transparent 25%),
      var(--ivory);
  }
  .login-panel__inner {
    width: min(430px, 100%);
  }
  .login-panel__head h1 {
    font-size: 38px;
  }
  .login-panel__corner {
    display: none;
  }
}

@media (max-width: 480px) {
  .login-panel {
    padding: 45px 20px 30px;
  }
  .login-panel__head h1 {
    font-size: 34px;
  }
  .role-card {
    padding: 14px;
  }
  .role-card__text strong {
    font-size: 16px;
  }
  .login-tips {
    grid-template-columns: 1fr;
  }
  .login-panel__footer {
    flex-direction: column;
    align-items: flex-start;
    gap: 9px;
  }
}
</style>
