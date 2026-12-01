import axios from 'axios'

const TOKEN_KEY = 'citywalk_token'
const ADMIN_TOKEN_KEY = 'citywalk_admin_token'

const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 4000,
  headers: { 'Content-Type': 'application/json' }
})

function isPublicRequest(config) {
  const url = String(config?.url || '').split('?')[0]
  const method = String(config?.method || 'get').toLowerCase()
  if (method !== 'get') return url.startsWith('/auth/')
  if (url.startsWith('/auth/')) return true
  if (['/routes/recommend', '/routes/hot', '/routes/search', '/posts', '/topics', '/teams', '/merchants', '/coupons/nearby', '/membership/plans'].includes(url)) return true
  if (/^\/routes\/\d+$/.test(url) || /^\/routes\/\d+\/share-poster$/.test(url)) return true
  if (/^\/posts\/\d+(\/comments)?$/.test(url) || /^\/topics\/[^/]+\/posts$/.test(url)) return true
  if (/^\/teams\/\d+$/.test(url)) return true
  return false
}

request.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  const adminToken = localStorage.getItem(ADMIN_TOKEN_KEY)
  const activeToken = config.url?.includes('/admin') ? adminToken || token : token || adminToken
  if (activeToken) {
    config.headers.Authorization = `Bearer ${activeToken}`
  }
  return config
})

request.interceptors.response.use(
  (response) => {
    const payload = response.data
    if (payload && typeof payload === 'object' && 'code' in payload) {
      if (payload.code === 0) return payload.data
      const error = new Error(payload.message || '请求失败')
      error.code = payload.code
      error.isPublicEndpoint = isPublicRequest(response.config)
      if (payload.code === 401 && !error.isPublicEndpoint) {
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(ADMIN_TOKEN_KEY)
        window.dispatchEvent(new CustomEvent('citywalk:unauthorized'))
      }
      return Promise.reject(error)
    }
    return payload
  },
  (error) => {
    const publicEndpoint = isPublicRequest(error.config)
    if (error.response?.status === 401 && !publicEndpoint) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(ADMIN_TOKEN_KEY)
      window.dispatchEvent(new CustomEvent('citywalk:unauthorized'))
    }
    const normalized = new Error(
      error.response?.data?.message || error.message || '网络连接异常，请稍后重试'
    )
    normalized.status = error.response?.status
    normalized.code = error.response?.data?.code
    normalized.isNetworkError = !error.response
    normalized.isPublicEndpoint = publicEndpoint
    return Promise.reject(normalized)
  }
)

export { TOKEN_KEY as AUTH_TOKEN_KEY, ADMIN_TOKEN_KEY }

export default request
