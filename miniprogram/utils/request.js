const { API_BASE, WS_BASE, ROOT_BASE, STORAGE_KEYS, CLOUD_ENV, CLOUD_SERVICE, USE_CLOUD_CONTAINER } = require('./config')

let redirecting = false
let loadingCount = 0

function startLoading(title) {
  loadingCount += 1
  wx.showLoading({ title: title || '加载中', mask: true })
}

function stopLoading() {
  loadingCount = Math.max(0, loadingCount - 1)
  if (loadingCount === 0) wx.hideLoading()
}

function buildUrl(path) {
  if (/^https?:\/\//.test(path)) return path
  return `${API_BASE}${path.startsWith('/') ? '' : '/'}${path}`
}

function buildCloudPath(path) {
  if (path.startsWith('/api/')) return path
  return `/api${path.startsWith('/') ? '' : '/'}${path}`
}

function clearSessionAndRedirect() {
  wx.removeStorageSync(STORAGE_KEYS.TOKEN)
  wx.removeStorageSync(STORAGE_KEYS.USER)
  if (redirecting) return
  redirecting = true
  const pages = getCurrentPages()
  const current = pages[pages.length - 1]
  const route = current ? current.route : ''
  if (route === 'pages/login/login') {
    redirecting = false
    return
  }
  wx.reLaunch({
    url: '/pages/login/login?reason=expired',
    complete: () => { setTimeout(() => { redirecting = false }, 600) }
  })
}

function normalizeError(res, fallback) {
  const payload = (res && res.data) || {}
  const err = new Error(payload.message || payload.msg || fallback || '请求失败，请稍后再试')
  err.code = payload.code || (res && res.statusCode) || -1
  err.statusCode = res && res.statusCode
  err.data = payload.data
  return err
}

/**
 * 统一请求封装：自动 JWT、业务 code 校验、401 登录跳转、错误 toast。
 * options: { method, data, header, auth, silent, loading, timeout }
 */
function request(path, options) {
  const opts = options || {}
  const token = wx.getStorageSync(STORAGE_KEYS.TOKEN)
  const header = Object.assign({
    'content-type': 'application/json'
  }, opts.header || {})
  if (opts.auth !== false && token) header.Authorization = `Bearer ${token}`
  if (opts.loading) startLoading(typeof opts.loading === 'string' ? opts.loading : '加载中')

  return new Promise((resolve, reject) => {
    const handleSuccess = (res) => {
      if (opts.loading) stopLoading()
      const payload = res.data || {}
      if (res.statusCode === 401 || payload.code === 401) {
        clearSessionAndRedirect()
        const err = normalizeError(res, '登录已过期')
        if (!opts.silent) wx.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
        reject(err)
        return
      }
      if (res.statusCode >= 200 && res.statusCode < 300 && (payload.code === 0 || payload.code === undefined || payload.code === 200)) {
        resolve(payload.data !== undefined ? payload.data : payload)
        return
      }
      const err = normalizeError(res)
      if (!opts.silent) wx.showToast({ title: err.message || '操作失败', icon: 'none', duration: 2200 })
      reject(err)
    }
    const handleFail = (err) => {
      if (opts.loading) stopLoading()
      const error = new Error('网络开小差了，请稍后再试')
      error.code = 'NETWORK_ERROR'
      error.original = err
      if (!opts.silent) {
        wx.showToast({ title: error.message, icon: 'none', duration: 2400 })
      }
      reject(error)
    }

    // 微信云托管内网调用：不耗公网流量、无需配置服务器域名，并自动带 x-wx-openid 等登录态。
    // 云托管实例冷启动约 15 秒，默认 15 秒超时会在最冷的一次请求上误报“服务未连接”，统一放宽到 30 秒。
    const timeout = opts.timeout || 30000
    if (USE_CLOUD_CONTAINER && wx.cloud && typeof wx.cloud.callContainer === 'function') {
      wx.cloud.callContainer({
        config: { env: CLOUD_ENV },
        path: buildCloudPath(path),
        method: (opts.method || 'GET').toUpperCase(),
        data: opts.data || {},
        header: Object.assign({}, header, { 'X-WX-SERVICE': CLOUD_SERVICE }),
        timeout
      }).then(handleSuccess).catch(handleFail)
      return
    }

    wx.request({
      url: buildUrl(path),
      method: (opts.method || 'GET').toUpperCase(),
      data: opts.data || {},
      header,
      timeout,
      success: handleSuccess,
      fail: handleFail
    })
  })
}

const get = (path, data, options) => request(path, Object.assign({ method: 'GET', data }, options || {}))
const post = (path, data, options) => request(path, Object.assign({ method: 'POST', data }, options || {}))
const put = (path, data, options) => request(path, Object.assign({ method: 'PUT', data }, options || {}))
const del = (path, data, options) => request(path, Object.assign({ method: 'DELETE', data }, options || {}))

function uploadFile(filePath, options) {
  const opts = options || {}
  const token = wx.getStorageSync(STORAGE_KEYS.TOKEN)
  if (opts.loading !== false) startLoading('上传中')
  return new Promise((resolve, reject) => {
    wx.uploadFile({
      url: buildUrl('/upload'),
      filePath,
      name: 'file',
      header: token ? { Authorization: `Bearer ${token}` } : {},
      formData: opts.formData || {},
      success(res) {
        if (opts.loading !== false) stopLoading()
        let payload = {}
        try {
          payload = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
        } catch (e) {
          payload = {}
        }
        if (res.statusCode === 401 || payload.code === 401) {
          clearSessionAndRedirect()
          reject(normalizeError(res, '登录已过期'))
          return
        }
        if (res.statusCode >= 200 && res.statusCode < 300 && (payload.code === 0 || payload.code === undefined)) {
          const data = payload.data !== undefined ? payload.data : payload
          const url = data && (data.url || data.fileUrl || data.path)
          if (url) {
            resolve(resolveUrl(url))
          } else {
            const err = new Error('上传结果缺少文件地址')
            if (!opts.silent) wx.showToast({ title: err.message, icon: 'none' })
            reject(err)
          }
          return
        }
        const err = normalizeError(res, '上传失败')
        if (!opts.silent) wx.showToast({ title: err.message, icon: 'none' })
        reject(err)
      },
      fail(err) {
        if (opts.loading !== false) stopLoading()
        const error = new Error('图片上传失败，请检查网络')
        error.code = 'NETWORK_ERROR'
        error.original = err
        if (!opts.silent) wx.showToast({ title: error.message, icon: 'none' })
        reject(error)
      }
    })
  })
}

function resolveUrl(url) {
  if (!url) return ''
  if (/^(https?:|wxfile:|data:)/.test(url)) return url
  if (url.indexOf('local://assets/') === 0) return `/${url.slice('local://'.length)}`
  if (url.indexOf('/assets/') === 0 || url.indexOf('/uploads/') === 0) return `${ROOT_BASE}${url}`
  if (url.startsWith('/')) return `${ROOT_BASE}${url}`
  return `${ROOT_BASE}/${url}`
}

module.exports = {
  request,
  get,
  post,
  put,
  del,
  uploadFile,
  upload: uploadFile,
  buildUrl,
  resolveUrl,
  clearSessionAndRedirect
}
