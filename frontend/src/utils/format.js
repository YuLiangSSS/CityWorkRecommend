export function formatNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '0'
  const number = Number(value)
  if (number >= 10000) return `${(number / 10000).toFixed(1).replace('.0', '')}w`
  if (number >= 1000) return `${(number / 1000).toFixed(1).replace('.0', '')}k`
  return String(number)
}

export function formatDuration(minutes) {
  const value = Number(minutes) || 0
  if (value < 60) return `${value} 分钟`
  const hour = Math.floor(value / 60)
  const min = value % 60
  return min ? `${hour} 小时 ${min} 分` : `${hour} 小时`
}

export function formatDistance(distance) {
  const value = Number(distance) || 0
  return value < 1 ? `${Math.round(value * 1000)} m` : `${value.toFixed(1)} km`
}

export function formatDate(value, withTime = false) {
  if (!value) return '—'
  const normalized = String(value).includes('T') ? String(value) : String(value).replace(' ', 'T')
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return value
  const datePart = `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
  if (!withTime) return datePart
  return `${datePart} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function relativeTime(value) {
  if (!value) return ''
  const normalized = String(value).includes('T') ? String(value) : String(value).replace(' ', 'T')
  const time = new Date(normalized).getTime()
  if (Number.isNaN(time)) return value
  const diff = Math.max(0, Date.now() - time)
  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return '刚刚'
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`
  if (diff < 30 * day) return `${Math.floor(diff / day)} 天前`
  return formatDate(value)
}

export function difficultyText(value) {
  const map = { EASY: '轻松', MODERATE: '适中', HARD: '进阶' }
  return map[value] || value || '轻松'
}

export function statusText(value, type = 'team') {
  const maps = {
    team: {
      RECRUITING: '招募中',
      FULL: '已满员',
      ONGOING: '进行中',
      FINISHED: '已结束',
      DISSOLVED: '已解散'
    },
    user: { ACTIVE: '正常', BANNED: '已封禁', FROZEN: '已冻结', MUTED: '已禁言' },
    audit: { PENDING: '待审核', PUBLISHED: '已通过', REJECTED: '已驳回', OFFLINE: '已下架' },
    coupon: { UNUSED: '待使用', USED: '已使用', EXPIRED: '已过期' },
    settlement: { PENDING: '待结算', SETTLED: '已结算' }
  }
  return maps[type]?.[value] || value || '—'
}

export function statusTone(value) {
  if (['ACTIVE', 'PUBLISHED', 'RECRUITING', 'UNUSED', 'SETTLED'].includes(value)) return 'success'
  if (['ONGOING', 'PENDING', 'FULL'].includes(value)) return 'warning'
  if (['BANNED', 'REJECTED', 'DISSOLVED', 'OFFLINE', 'EXPIRED'].includes(value)) return 'danger'
  if (value === 'FROZEN') return 'warning'
  return 'info'
}

export function initials(name = '巷') {
  return String(name).slice(0, 1)
}

export function toDateInput(value) {
  if (!value) return ''
  const normalized = String(value).includes('T') ? String(value) : String(value).replace(' ', 'T')
  const date = new Date(normalized)
  if (Number.isNaN(date.getTime())) return ''
  const offset = date.getTimezoneOffset()
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16)
}

export function downloadTextFile(content, filename, mime = 'text/plain') {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
