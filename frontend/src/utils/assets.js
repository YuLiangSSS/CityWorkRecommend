const browserHost =
  typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : '127.0.0.1'
const ASSET_BASE = (
  import.meta.env.VITE_ASSET_BASE_URL ||
  (import.meta.env.DEV ? `${window.location.protocol}//${browserHost}:8080` : window.location.origin)
).replace(/\/$/, '')

/**
 * API 返回的图片可能是 /assets/... 或 /uploads/...。
 * 这类图片托管在 Spring Boot 基线地址上，而不是 /api，需要统一补全。
 * data/blob/http(s)/前端本地封面则原样返回。
 */
export function resolveAssetUrl(value) {
  if (!value || typeof value !== 'string') return ''
  const url = value.trim()
  if (!url) return ''
  if (/^(?:https?:|data:|blob:)/i.test(url)) return url
  if (url.startsWith('/assets/') || url.startsWith('/uploads/')) {
    return `${ASSET_BASE}${url}`
  }
  return url
}

export default resolveAssetUrl
