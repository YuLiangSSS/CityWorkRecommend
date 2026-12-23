const { ROOT_BASE } = require('./config')

const COVER_FALLBACKS = [
  '/assets/images/covers/route-1.jpg',
  '/assets/images/covers/route-2.jpg',
  '/assets/images/covers/route-3.jpg',
  '/assets/images/covers/route-4.jpg',
  '/assets/images/covers/route-5.jpg',
  '/assets/images/covers/route-6.jpg',
  '/assets/images/covers/route-7.jpg',
  '/assets/images/covers/route-8.jpg'
]

function pad(n) {
  return n < 10 ? `0${n}` : `${n}`
}

function toDate(value) {
  if (!value) return null
  if (value instanceof Date) return value
  if (typeof value === 'number') return new Date(value)
  if (typeof value === 'string') {
    const normalized = value.indexOf('T') > -1 ? value : value.replace(/-/g, '/')
    const d = new Date(normalized)
    return isNaN(d.getTime()) ? null : d
  }
  return null
}

function formatDate(value, withTime) {
  const d = toDate(value)
  if (!d) return ''
  const base = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  return withTime ? `${base} ${pad(d.getHours())}:${pad(d.getMinutes())}` : base
}

function formatDateTime(value) {
  return formatDate(value, true)
}

function formatShortDate(value) {
  const d = toDate(value)
  if (!d) return ''
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

function formatDateTimeCN(value) {
  const d = toDate(value)
  if (!d) return ''
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function formatRelative(value) {
  const d = toDate(value)
  if (!d) return ''
  const diff = Date.now() - d.getTime()
  if (diff < 0) {
    const ahead = Math.abs(diff)
    if (ahead < 3600000) return `${Math.max(1, Math.floor(ahead / 60000))}分钟后`
    if (ahead < 86400000) return `${Math.floor(ahead / 3600000)}小时后`
    return `${Math.floor(ahead / 86400000)}天后`
  }
  if (diff < 60 * 1000) return '刚刚'
  if (diff < 3600 * 1000) return `${Math.floor(diff / 60000)}分钟前`
  if (diff < 86400 * 1000) return `${Math.floor(diff / 3600000)}小时前`
  if (diff < 7 * 86400 * 1000) return `${Math.floor(diff / 86400000)}天前`
  return formatShortDate(value)
}

function formatCount(value) {
  const n = Number(value) || 0
  if (n >= 100000) return `${(n / 10000).toFixed(1)}万`
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return `${n}`
}

function formatDistance(value) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'string' && /[a-zA-Z\u4e00-\u9fa5]/.test(value)) return value
  let n = Number(value)
  if (isNaN(n)) return String(value)
  if (n > 100) n = n / 1000
  if (n < 0.1) return '<0.1km'
  return `${n < 10 ? n.toFixed(1).replace('.0', '') : Math.round(n)}km`
}

function distanceKm(value) {
  if (value === null || value === undefined || value === '') return 0
  if (typeof value === 'string') {
    const n = parseFloat(value)
    if (isNaN(n)) return 0
    if (value.indexOf('m') > -1 && value.indexOf('km') === -1) return n / 1000
    return n
  }
  const n = Number(value)
  return n > 100 ? n / 1000 : n
}

function formatDuration(value) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'string' && /[小时分钟h]/.test(value)) return value
  let n = Number(value)
  if (isNaN(n)) return String(value)
  if (n <= 24) n = n * 60
  if (n < 60) return `${Math.round(n)}分钟`
  const hours = Math.floor(n / 60)
  const mins = Math.round(n % 60)
  return mins ? `${hours}小时${mins}分` : `${hours}小时`
}

function durationMinutes(value) {
  if (!value) return 0
  if (typeof value === 'string') {
    const h = /(\d+(?:\.\d+)?)\s*小时/.exec(value)
    const m = /(\d+)\s*分钟/.exec(value)
    if (h || m) return (h ? parseFloat(h[1]) * 60 : 0) + (m ? parseInt(m[1], 10) : 0)
    const n = parseFloat(value)
    return isNaN(n) ? 0 : n
  }
  const n = Number(value)
  return n <= 24 ? n * 60 : n
}

function formatCalories(value) {
  const n = Number(value) || 0
  return n ? `${Math.round(n)} kcal` : '—'
}

const DIFFICULTY_MAP = {
  EASY: '轻松',
  BEGINNER: '轻松',
  MEDIUM: '适中',
  NORMAL: '适中',
  HARD: '挑战',
  DIFFICULT: '挑战',
  '轻松': '轻松',
  '适中': '适中',
  '中等': '适中',
  '困难': '挑战',
  '挑战': '挑战'
}

function difficultyLabel(value) {
  if (!value) return '适中'
  return DIFFICULTY_MAP[value] || DIFFICULTY_MAP[String(value).toUpperCase()] || String(value)
}

const TEAM_STATUS_MAP = {
  RECRUITING: '招募中',
  OPEN: '招募中',
  FULL: '已满员',
  ONGOING: '进行中',
  STARTED: '进行中',
  FINISHED: '已结束',
  ENDED: '已结束',
  DISSOLVED: '已解散',
  CANCELLED: '已取消'
}

function teamStatusLabel(value) {
  if (!value) return '招募中'
  return TEAM_STATUS_MAP[String(value).toUpperCase()] || String(value)
}

const COUPON_STATUS_MAP = {
  UNUSED: '可使用',
  AVAILABLE: '可使用',
  USED: '已使用',
  EXPIRED: '已过期',
  LOCKED: '已锁定'
}

function couponStatusLabel(value) {
  if (!value) return '可使用'
  return COUPON_STATUS_MAP[String(value).toUpperCase()] || String(value)
}

function formatPrice(value, withSymbol) {
  const n = Number(value)
  if (isNaN(n)) return String(value || '')
  const symbol = withSymbol === false ? '' : '¥'
  return `${symbol}${n % 1 === 0 ? n : n.toFixed(2)}`
}

function coverFallback(id) {
  const n = Math.abs(parseInt(id, 10) || 1)
  return COVER_FALLBACKS[(n - 1) % COVER_FALLBACKS.length]
}

function avatarFallback() {
  return '/assets/images/avatar-default.png'
}

function localImagePath(url) {
  const path = String(url || '')
  const cover = path.match(/^\/assets\/route-([1-8])\.jpg$/)
  if (cover) return `/assets/images/covers/route-${cover[1]}.jpg`
  const avatar = path.match(/^\/assets\/avatar-(1|2|3|4|5|6|admin)\.png$/)
  if (avatar) return `/assets/images/avatars/avatar-${avatar[1]}.jpg`
  if (/^\/assets\/avatar-[^/]+$/.test(path)) return avatarFallback()
  return ''
}

function resolveImage(url, id, fallback) {
  if (!url) return fallback !== undefined ? fallback : coverFallback(id)
  if (url.indexOf('local://assets/') === 0) return `/${url.slice('local://'.length)}`
  if (/^(https?:|wxfile:|data:)/.test(url)) return url
  // 后端 seed 的 coverUrl 是 /assets/route-N.jpg，小程序包内已带同名封面，优先用本地文件，免受域名限制。
  const local = localImagePath(url)
  if (local) return local
  if (url.indexOf('/assets/') === 0 || url.indexOf('/uploads/') === 0) return `${ROOT_BASE}${url}`
  if (url.indexOf('/') === 0) return `${ROOT_BASE}${url}`
  return `${ROOT_BASE}/${url}`
}

function getInitial(name) {
  const s = String(name || '巷友').trim()
  return s ? s.slice(0, 1) : '巷'
}

function maskPhone(phone) {
  if (!phone) return ''
  return String(phone).replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
}

function pluralTag(tag) {
  if (!tag) return ''
  return tag.charAt(0) === '#' ? tag : `#${tag}#`
}

module.exports = {
  formatDate,
  formatDateTime,
  formatDateTimeCN,
  formatShortDate,
  formatRelative,
  formatCount,
  formatDistance,
  distanceKm,
  formatDuration,
  durationMinutes,
  formatCalories,
  difficultyLabel,
  teamStatusLabel,
  couponStatusLabel,
  formatPrice,
  coverFallback,
  avatarFallback,
  resolveImage,
  getInitial,
  maskPhone,
  pluralTag,
  pad
}
