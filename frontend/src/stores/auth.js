import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authApi } from '@/api/auth'
import { ADMIN_TOKEN_KEY, AUTH_TOKEN_KEY } from '@/api/request'

const USER_KEY = 'citywalk_user'
const ADMIN_USER_KEY = 'citywalk_admin_user'

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem(AUTH_TOKEN_KEY) || '')
  const adminToken = ref(localStorage.getItem(ADMIN_TOKEN_KEY) || '')
  const user = ref(readJson(USER_KEY))
  const adminUser = ref(readJson(ADMIN_USER_KEY))
  const initialized = ref(false)
  const loading = ref(false)

  const isLoggedIn = computed(() => Boolean(token.value || adminToken.value))
  const currentUser = computed(() => (adminUser.value ? adminUser.value : user.value))
  const role = computed(() => currentUser.value?.role || '')
  const isAdmin = computed(() =>
    ['ADMIN', 'OPERATOR', 'AUDITOR'].includes(role.value) && Boolean(adminToken.value || token.value)
  )
  const isMerchant = computed(() => role.value === 'MERCHANT' && Boolean(adminToken.value || token.value))
  const isLeader = computed(() => role.value === 'LEADER')
  const roleLabel = computed(
    () =>
      ({
        USER: '漫游者',
        LEADER: '领队',
        ADMIN: '超级管理员',
        OPERATOR: '运营专员',
        AUDITOR: '内容审核员',
        MERCHANT: '商家管理员'
      })[role.value] || '游客'
  )

  function persistUser() {
    if (user.value) localStorage.setItem(USER_KEY, JSON.stringify(user.value))
    else localStorage.removeItem(USER_KEY)
  }

  function persistAdminUser() {
    if (adminUser.value) localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(adminUser.value))
    else localStorage.removeItem(ADMIN_USER_KEY)
  }

  function setSession(payload) {
    if (!payload?.token) return
    token.value = payload.token
    user.value = payload.user || user.value
    adminToken.value = ''
    adminUser.value = null
    localStorage.removeItem(ADMIN_TOKEN_KEY)
    localStorage.removeItem(ADMIN_USER_KEY)
    localStorage.setItem(AUTH_TOKEN_KEY, payload.token)
    persistUser()
  }

  function setAdminSession(payload) {
    if (!payload?.token) return
    adminToken.value = payload.token
    adminUser.value = payload.user
    token.value = ''
    user.value = null
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.setItem(ADMIN_TOKEN_KEY, payload.token)
    persistAdminUser()
  }

  async function loginDev(roleType = 'USER', nickname = '') {
    loading.value = true
    try {
      const data = await authApi.devLogin(roleType, nickname)
      setSession(data)
      initialized.value = true
      return data
    } finally {
      loading.value = false
    }
  }

  async function loginWechat(payload) {
    loading.value = true
    try {
      const data = await authApi.wechatLogin(payload)
      setSession(data)
      initialized.value = true
      return data
    } finally {
      loading.value = false
    }
  }

  async function loginAdmin(username, password) {
    loading.value = true
    try {
      const data = await authApi.adminLogin(username, password)
      setAdminSession(data)
      initialized.value = true
      return data
    } finally {
      loading.value = false
    }
  }

  async function fetchMe() {
    if (!token.value) return user.value
    try {
      const me = await authApi.me()
      if (me) {
        user.value = { ...user.value, ...me }
        persistUser()
      }
    } catch (error) {
      if (error.code === 401) clearSession()
    }
    return user.value
  }

  async function restore() {
    if (initialized.value) return
    initialized.value = true
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY)
    const storedAdminToken = localStorage.getItem(ADMIN_TOKEN_KEY)
    token.value = storedToken || ''
    adminToken.value = storedAdminToken || ''
    user.value = readJson(USER_KEY)
    adminUser.value = readJson(ADMIN_USER_KEY)
    if (token.value && !user.value) await fetchMe()
  }

  function clearSession() {
    token.value = ''
    user.value = null
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  }

  function clearAdminSession() {
    adminToken.value = ''
    adminUser.value = null
    localStorage.removeItem(ADMIN_TOKEN_KEY)
    localStorage.removeItem(ADMIN_USER_KEY)
  }

  async function logout() {
    await authApi.logout()
    clearSession()
    clearAdminSession()
  }

  function logoutAdmin() {
    clearAdminSession()
  }

  function handleUnauthorized() {
    clearSession()
    clearAdminSession()
  }

  function updateLocalUser(patch) {
    if (!user.value) return
    user.value = { ...user.value, ...patch }
    persistUser()
  }

  return {
    token,
    adminToken,
    user,
    adminUser,
    initialized,
    loading,
    isLoggedIn,
    currentUser,
    role,
    roleLabel,
    isAdmin,
    isMerchant,
    isLeader,
    loginDev,
    loginWechat,
    loginAdmin,
    fetchMe,
    restore,
    logout,
    logoutAdmin,
    handleUnauthorized,
    updateLocalUser
  }
})
