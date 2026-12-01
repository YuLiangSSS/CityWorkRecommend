const API_BASE = 'http://127.0.0.1:8080/api'
const WS_BASE = 'ws://127.0.0.1:8080'
const ROOT_BASE = 'http://127.0.0.1:8080'

const STORAGE_KEYS = {
  TOKEN: 'citywalk_token',
  USER: 'citywalk_user',
  LOCATION: 'citywalk_location',
  AUTO_LOGIN: 'citywalk_auto_login',
  ONBOARDED: 'citywalk_onboarded'
}

const TAB_PAGES = [
  '/pages/index/index',
  '/pages/teams/index',
  '/pages/community/index',
  '/pages/profile/profile'
]

const INTEREST_FALLBACK = [
  { id: 1, name: '历史建筑', icon: '🏛', color: '#E8DCC7' },
  { id: 2, name: '探店美食', icon: '🥢', color: '#E5CDBB' },
  { id: 3, name: '摄影', icon: '📷', color: '#CFDDD3' },
  { id: 4, name: '市井烟火', icon: '🏮', color: '#E7D9BE' },
  { id: 5, name: '建筑美学', icon: '📐', color: '#E9C8B2' },
  { id: 6, name: '咖啡', icon: '☕', color: '#D8D4E2' },
  { id: 7, name: '艺术', icon: '🎨', color: '#D3E1CD' },
  { id: 8, name: '自然徒步', icon: '🌿', color: '#E5D4BB' },
  { id: 9, name: '茶文化', icon: '🍵', color: '#D6E3D5' },
  { id: 10, name: '夜景', icon: '🌙', color: '#E2D6C2' },
  { id: 11, name: '湖景', icon: '🌊', color: '#CFE0E4' },
  { id: 12, name: '工业风', icon: '🏭', color: '#E0D9CA' }
]

module.exports = {
  API_BASE,
  WS_BASE,
  ROOT_BASE,
  STORAGE_KEYS,
  TAB_PAGES,
  INTEREST_FALLBACK
}
