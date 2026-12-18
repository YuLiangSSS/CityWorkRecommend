// 微信云托管生产环境：env prod-d3gseqx3n422eb32b / 服务 springboot-ylwq。
// 接口走 wx.cloud.callContainer 内网通道（无需配置服务器域名）。
// api.yulau.space 的云托管自定义域名绑定被 ICP 校验拦截前，静态资源与 WebSocket
// 先使用云托管控制台提供的默认测试域名 / WebSocket 地址。
const CLOUD_DEFAULT_DOMAIN = 'https://springboot-ylwq-368139-12-1564536454.sh.run.tcloudbase.com'
const CLOUD_WS_BASE = 'wss://springboot-ylwq-prod-d3gseqx3n422eb32b-1564536454.ap-shanghai.run.wxcloudrun.com'
const CLOUD_ENV = 'prod-d3gseqx3n422eb32b'
const CLOUD_SERVICE = 'springboot-ylwq'
const USE_CLOUD_CONTAINER = true
const API_BASE = `${CLOUD_DEFAULT_DOMAIN}/api`
const WS_BASE = CLOUD_WS_BASE
const ROOT_BASE = CLOUD_DEFAULT_DOMAIN

// 微信公众平台「公共服务模板库 → 一次性订阅」选定并复制的模板 ID（非密钥，可随小程序代码发布）
const SUBSCRIBE_TEMPLATES = {
  teamApprove: 'gd2T6kv3Q-gz9b6iBoDy-mCjk1E3OkYF_6zXP3a5QPQ',
  tripRemind: 'e-2a2W5PFP2CJII2cV5TXh5-1qSHRx9_VqeBaCmaFhk',
  audit: 'g4lz93qyUlRULlCrAlphAR3rMBfuSiSRqVLNbWwtSAU'
}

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
  CLOUD_DEFAULT_DOMAIN,
  CLOUD_WS_BASE,
  CLOUD_ENV,
  CLOUD_SERVICE,
  USE_CLOUD_CONTAINER,
  API_BASE,
  WS_BASE,
  ROOT_BASE,
  SUBSCRIBE_TEMPLATES,
  STORAGE_KEYS,
  TAB_PAGES,
  INTEREST_FALLBACK
}
