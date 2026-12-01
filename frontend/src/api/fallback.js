import { clone } from '@/data/mock'

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export function shouldUseFallback(error) {
  return Boolean(
    error?.isNetworkError ||
      !error?.status ||
      error?.status === 404 ||
      error?.status >= 500 ||
      error?.code === 500 ||
      (error?.isPublicEndpoint && [401, 403].includes(error?.status || error?.code))
  )
}

export async function withFallback(loader, fallback, options = {}) {
  try {
    return await loader()
  } catch (error) {
    if (!shouldUseFallback(error)) throw error
    if (options.silent !== true && import.meta.env.DEV) {
      console.info(`[citywalk] 接口不可用，使用本地演示数据：${error.message}`)
    }
    await delay(options.delay ?? 180)
    const value = typeof fallback === 'function' ? await fallback(error) : fallback
    return clone(value)
  }
}

export function paginate(list, page = 1, size = 10) {
  const current = Math.max(1, Number(page) || 1)
  const pageSize = Math.max(1, Number(size) || 10)
  return {
    records: list.slice((current - 1) * pageSize, current * pageSize),
    total: list.length,
    page: current,
    size: pageSize
  }
}

export function matchKeyword(text, keyword) {
  if (!keyword) return true
  return String(text || '')
    .toLowerCase()
    .includes(String(keyword).toLowerCase())
}
