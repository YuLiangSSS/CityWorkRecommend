const fmt = require('./format')

function pick(obj, keys, fallback) {
  if (!obj) return fallback
  for (let i = 0; i < keys.length; i += 1) {
    const value = obj[keys[i]]
    if (value !== undefined && value !== null && value !== '') return value
  }
  return fallback
}

function num(value, fallback) {
  if (value === null || value === undefined || value === '') return fallback || 0
  const n = Number(value)
  return isNaN(n) ? (fallback || 0) : n
}

function array(value) {
  if (!value) return []
  if (Array.isArray(value)) return value
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return []
    if (trimmed.charAt(0) === '[') {
      try {
        const parsed = JSON.parse(trimmed)
        return Array.isArray(parsed) ? parsed : []
      } catch (e) {
        return []
      }
    }
    return trimmed.split(/[,，]/).map((item) => item.trim()).filter(Boolean)
  }
  return []
}

function pageData(data) {
  if (Array.isArray(data)) {
    return { records: data, total: data.length, page: 1, size: data.length, hasMore: false }
  }
  const payload = data || {}
  const records = payload.records || payload.list || payload.items || payload.rows || payload.data || []
  const total = num(pick(payload, ['total', 'totalCount', 'count'], records.length), records.length)
  const page = num(pick(payload, ['page', 'pageNum', 'current'], 1), 1)
  const size = num(pick(payload, ['size', 'pageSize', 'pageSizeNum'], records.length || 10), 10)
  return {
    records: Array.isArray(records) ? records : [],
    total,
    page,
    size,
    hasMore: payload.hasMore !== undefined ? !!payload.hasMore : page * size < total,
    raw: payload
  }
}

function normalizeUser(raw) {
  const user = raw || {}
  const nickname = pick(user, ['nickname', 'nickName', 'name', 'displayName'], '巷友')
  return {
    id: pick(user, ['id', 'userId', 'uid'], ''),
    nickname,
    avatar: fmt.resolveImage(pick(user, ['avatar', 'avatarUrl', 'headImg', 'portrait'], ''), '', fmt.avatarFallback()),
    city: pick(user, ['city', 'locationCity'], '杭州'),
    bio: pick(user, ['bio', 'signature', 'intro', 'description'], ''),
    gender: pick(user, ['gender', 'sex'], ''),
    phone: pick(user, ['phone', 'mobile'], ''),
    phoneMasked: fmt.maskPhone(pick(user, ['phone', 'mobile'], '')),
    creditScore: num(pick(user, ['creditScore', 'credit', 'score'], 100), 100),
    level: pick(user, ['level', 'levelName', 'creditLevel'], '良好'),
    frozenScore: num(pick(user, ['frozenScore', 'frozenCredit', 'frozenPoints', 'creditFrozen'], 0), 0),
    isRealName: !!(user.isRealName || user.realNameVerified || user.verified || user.realNameStatus && String(user.realNameStatus).toUpperCase() === 'VERIFIED'),
    isVip: !!(user.isVip || user.vip || user.member || Number(user.vipLevel || 0) > 0),
    vipLevel: pick(user, ['vipLevel', 'memberLevel'], ''),
    interests: array(pick(user, ['interests', 'tags', 'interestTags'], [])),
    createdAt: pick(user, ['createdAt', 'createTime', 'createdTime'], ''),
    raw: user
  }
}

function normalizeSpot(raw, index) {
  const spot = raw || {}
  return {
    id: pick(spot, ['id', 'spotId', 'waypointId'], `spot-${index + 1}`),
    name: pick(spot, ['name', 'spotName', 'title'], `途经点 ${index + 1}`),
    description: pick(spot, ['description', 'intro', 'content', 'remark'], ''),
    latitude: num(pick(spot, ['latitude', 'lat'], 0), 0),
    longitude: num(pick(spot, ['longitude', 'lng', 'lon'], 0), 0),
    image: fmt.resolveImage(pick(spot, ['image', 'imageUrl', 'cover', 'photo'], ''), '', ''),
    index: num(pick(spot, ['index', 'sort', 'orderNum', 'seq', 'seqNo'], index + 1), index + 1),
    checked: !!(spot.checked || spot.isChecked || spot.checkedIn),
    checkinTime: pick(spot, ['checkinTime', 'checkedAt'], ''),
    distance: pick(spot, ['distance', 'distanceTo'], ''),
    raw: spot
  }
}

function normalizeRoute(raw) {
  const wrapper = raw && raw.route && typeof raw.route === 'object' && !Array.isArray(raw.route) ? raw : null
  const route = wrapper ? wrapper.route : (raw || {})
  const id = pick(route, ['id', 'routeId'], '')
  const cover = fmt.resolveImage(pick(route, ['cover', 'coverUrl', 'coverImage', 'image', 'imageUrl', 'thumbnail'], ''), id)
  const spotsRaw = pick(route, ['spots', 'waypoints', 'spotList', 'points', 'routeSpots'], [])
  const spots = array(spotsRaw).map(normalizeSpot)
  const rawDistance = pick(route, ['distanceKm', 'distance', 'totalDistance', 'length'], 0)
  const distanceKm = fmt.distanceKm(rawDistance)
  const rawDuration = pick(route, ['durationMin', 'durationMinutes', 'duration', 'estimatedDuration', 'timeCost'], 0)
  const durationMinutes = fmt.durationMinutes(rawDuration)
  const centerLat = num(pick(route, ['latitude', 'lat', 'centerLat'], spots[0] ? spots[0].latitude : 30.255), 30.255)
  const centerLng = num(pick(route, ['longitude', 'lng', 'centerLng'], spots[0] ? spots[0].longitude : 120.144), 120.144)
  const difficulty = pick(route, ['difficulty', 'difficultyLevel', 'level'], 'MEDIUM')
  return {
    id,
    title: pick(route, ['title', 'name', 'routeName'], '未命名路线'),
    subtitle: pick(route, ['subtitle', 'brief', 'summary', 'shortDesc'], ''),
    description: pick(route, ['description', 'detail', 'content', 'intro'], ''),
    city: pick(route, ['city', 'cityName'], '杭州'),
    district: pick(route, ['district', 'area'], ''),
    cover,
    distanceKm,
    distanceFromUserKm: wrapper ? num(wrapper.distanceKm, 0) : 0,
    distanceText: pick(route, ['distanceText'], fmt.formatDistance(distanceKm)),
    durationMinutes,
    durationText: pick(route, ['durationText'], fmt.formatDuration(durationMinutes)),
    calories: num(pick(route, ['calories', 'calorie', 'kcal'], 0), 0),
    caloriesText: fmt.formatCalories(num(pick(route, ['calories', 'calorie', 'kcal'], 0), 0)),
    difficulty,
    difficultyText: fmt.difficultyLabel(difficulty),
    tags: array(pick(route, ['tags', 'themeTags', 'labels', 'topics'], [])),
    reason: wrapper ? pick(wrapper, ['reason', 'recommendReason'], '') : pick(route, ['reason', 'recommendReason', 'recReason', 'recommendation'], ''),
    recommendScore: wrapper ? num(wrapper.score, 0) : 0,
    matchedTags: wrapper ? array(wrapper.matchedTags) : [],
    spots,
    centerLat,
    centerLng,
    favorite: !!(route.favorite || route.favorited || route.isFavorite || route.collected),
    favoriteCount: num(pick(route, ['favoriteCount', 'collectCount', 'favorites'], 0), 0),
    viewCount: num(pick(route, ['viewCount', 'views', 'browseCount'], 0), 0),
    checkinCount: num(pick(route, ['checkinCount', 'checkins'], 0), 0),
    hotScore: num(pick(route, ['hotScore', 'heat', 'score', 'popularity'], 0), 0),
    rank: num(pick(route, ['rank', 'sort'], 0), 0),
    author: pick(route, ['author', 'creatorName', 'username'], '巷游编辑部'),
    createdAt: pick(route, ['createdAt', 'createTime'], ''),
    raw: route,
    wrapper: wrapper || null
  }
}

function normalizeTeamMember(raw) {
  const member = normalizeUser(raw)
  member.role = pick(raw, ['role', 'memberRole', 'teamRole'], 'MEMBER')
  member.status = pick(raw, ['status', 'memberStatus', 'applyStatus'], 'APPROVED')
  member.joinedAt = pick(raw, ['joinedAt', 'joinTime', 'createdAt'], '')
  member.message = pick(raw, ['message', 'applyMessage', 'remark'], '')
  member.isLeader = !!(raw && (raw.isLeader || String(member.role).toUpperCase() === 'LEADER' || String(member.role).toUpperCase() === 'CAPTAIN'))
  return member
}

function normalizeTeam(raw) {
  const team = raw || {}
  const routeRaw = team.route || team.routeInfo || team.routeDetail || {}
  const route = normalizeRoute(routeRaw)
  const leaderRaw = team.leader || team.organizer || team.captain || team.owner || {}
  const leader = normalizeTeamMember(Object.keys(leaderRaw).length ? leaderRaw : {
    id: pick(team, ['leaderId', 'ownerId'], ''),
    nickname: pick(team, ['leaderName', 'ownerName'], '队长'),
    avatar: pick(team, ['leaderAvatar', 'ownerAvatar'], ''),
    creditScore: pick(team, ['leaderCredit', 'leaderCreditScore'], 100)
  })
  const members = array(pick(team, ['members', 'memberList', 'teamMembers'], []))
    .filter((member) => {
      const status = String((member && (member.status || member.memberStatus)) || 'APPROVED').toUpperCase()
      return status === 'APPROVED' || status === 'LEADER'
    })
    .map(normalizeTeamMember)
  const applications = array(pick(team, ['applications', 'applyList', 'pendingApplications'], [])).map(normalizeTeamMember)
  let count = num(pick(team, ['currentMembers', 'memberCount', 'currentMemberCount', 'joinedCount'], 0), 0)
  if (!count && members.length) count = members.length
  const maxMembers = num(pick(team, ['maxMembers', 'maxMemberCount', 'memberLimit', 'capacity'], 8), 8)
  const status = pick(team, ['status', 'teamStatus', 'state'], 'RECRUITING')
  return {
    id: pick(team, ['id', 'teamId'], ''),
    title: pick(team, ['title', 'name', 'teamName'], '周末漫行小队'),
    routeId: pick(team, ['routeId'], route.id),
    route,
    routeTitle: pick(team, ['routeTitle', 'routeName'], route.title || '未选择路线'),
    cover: fmt.resolveImage(pick(team, ['coverUrl', 'cover', 'coverImage'], route.cover || ''), route.id || pick(team, ['routeId'], ''), route.cover || fmt.coverFallback(route.id || pick(team, ['routeId'], ''))),
    status,
    statusText: fmt.teamStatusLabel(status),
    startTime: pick(team, ['startTime', 'startAt', 'departureTime', 'meetTime'], ''),
    meetingPoint: pick(team, ['meetingPoint', 'meetingAddress', 'meetingPlace'], '待定集合点'),
    meetingLat: num(pick(team, ['meetingLat', 'meetingLatitude'], 0), 0),
    meetingLng: num(pick(team, ['meetingLng', 'meetingLongitude'], 0), 0),
    description: pick(team, ['description', 'intro', 'notice', 'remark'], ''),
    leader,
    leaderId: leader.id || pick(team, ['leaderId', 'ownerId'], ''),
    leaderName: leader.nickname,
    leaderAvatar: leader.avatar,
    leaderCredit: leader.creditScore,
    members,
    applications: applications.length ? applications : array(pick(team, ['applications'], [])).map(normalizeTeamMember),
    currentMembers: Math.min(count, maxMembers),
    maxMembers,
    remaining: Math.max(0, maxMembers - count),
    isLeader: !!(team.isLeader || team.mineLeader || team.owner),
    isMember: !!(team.isMember || team.joined || team.mine),
    myStatus: pick(team, ['myStatus', 'memberStatus', 'applyStatus'], ''),
    contractCredit: num(pick(team, ['depositCredit', 'contractCredit', 'deposit', 'creditDeposit'], 10), 10),
    city: pick(team, ['city', 'cityName'], route.city || '杭州'),
    createdAt: pick(team, ['createdAt', 'createTime'], ''),
    canReview: !!(team.canReview || String(status).toUpperCase() === 'FINISHED'),
    raw: team
  }
}

function normalizePost(raw) {
  const post = raw || {}
  const authorRaw = post.user || post.author || post.userInfo || post.creator || {}
  const author = normalizeUser(Object.keys(authorRaw).length ? authorRaw : {
    id: pick(post, ['userId', 'authorId'], ''),
    nickname: pick(post, ['nickname', 'authorName', 'userName'], '巷友'),
    avatar: pick(post, ['avatar', 'authorAvatar', 'userAvatar'], '')
  })
  const topicRaw = pick(post, ['topic', 'topicName', 'tag'], '')
  const topic = typeof topicRaw === 'string' ? topicRaw.replace(/#/g, '') : ''
  const routeRaw = post.route || post.routeInfo || {}
  return {
    id: pick(post, ['id', 'postId'], ''),
    content: pick(post, ['content', 'text', 'body'], ''),
    images: array(pick(post, ['images', 'imageUrls', 'imageList', 'pics'], [])).filter(Boolean).map((url) => fmt.resolveImage(url)),
    author,
    topic,
    routeId: pick(post, ['routeId'], routeRaw.id || ''),
    routeTitle: pick(post, ['routeTitle', 'routeName'], routeRaw.title || ''),
    routeCover: fmt.resolveImage(pick(post, ['routeCover', 'coverUrl'], routeRaw.coverUrl || ''), '', ''),
    likeCount: num(pick(post, ['likeCount', 'likes', 'praiseCount'], 0), 0),
    liked: !!(post.liked || post.isLiked || post.praised),
    commentCount: num(pick(post, ['commentCount', 'comments', 'replyCount'], 0), 0),
    repostCount: num(pick(post, ['repostCount', 'reposts', 'shareCount'], 0), 0),
    status: pick(post, ['status', 'auditStatus'], 'APPROVED'),
    createdAt: pick(post, ['createdAt', 'createTime', 'publishTime'], ''),
    location: pick(post, ['location', 'address'], ''),
    raw: post
  }
}

function normalizeComment(raw) {
  const comment = raw || {}
  const userRaw = comment.user || comment.author || comment.userInfo || {}
  return {
    id: pick(comment, ['id', 'commentId'], ''),
    content: pick(comment, ['content', 'text'], ''),
    user: normalizeUser(userRaw),
    parentId: pick(comment, ['parentId'], ''),
    replyTo: pick(comment, ['replyToName', 'replyTo', 'parentUserName'], ''),
    likeCount: num(pick(comment, ['likeCount', 'likes'], 0), 0),
    createdAt: pick(comment, ['createdAt', 'createTime'], ''),
    raw: comment
  }
}

function couponValue(coupon) {
  let amount = num(pick(coupon, ['discountAmount', 'amount', 'value', 'discount'], 0), 0)
  const desc = pick(coupon, ['discountDesc', 'description', 'subtitle', 'remark'], '')
  if (!amount) {
    const direct = /立减\s*(\d+(?:\.\d+)?)/.exec(desc)
    if (direct) amount = Number(direct[1])
  }
  if (amount > 0) return { amount, valueText: fmt.formatPrice(amount, false), valuePrefix: '¥' }
  const discount = /(\d+(?:\.\d+)?)\s*折/.exec(desc)
  if (discount) return { amount: 0, valueText: `${discount[1]}折`, valuePrefix: '' }
  if (/半价/.test(desc)) return { amount: 0, valueText: '半价', valuePrefix: '' }
  if (/体验/.test(desc)) return { amount: 0, valueText: '体验', valuePrefix: '' }
  const price = /(\d+(?:\.\d+)?)\s*元/.exec(desc)
  if (price) return { amount: 0, valueText: price[1], valuePrefix: '¥' }
  if (/赠/.test(desc)) return { amount: 0, valueText: '赠', valuePrefix: '' }
  return { amount: 0, valueText: '券', valuePrefix: '' }
}

function normalizeCoupon(raw) {
  const coupon = raw || {}
  const merchant = coupon.merchant || coupon.merchantInfo || {}
  const value = couponValue(coupon)
  const desc = pick(coupon, ['discountDesc', 'description', 'subtitle', 'remark'], '')
  const minSpend = num(pick(coupon, ['minSpend', 'threshold', 'minAmount', 'conditionAmount'], 0), 0)
  const fullMatch = /满\s*(\d+(?:\.\d+)?)/.exec(desc)
  const threshold = minSpend || (fullMatch ? Number(fullMatch[1]) : 0)
  return {
    id: pick(coupon, ['id', 'couponId', 'templateId'], ''),
    couponId: pick(coupon, ['couponId', 'templateId'], coupon.id || ''),
    title: pick(coupon, ['title', 'name', 'couponName'], '巷游优惠券'),
    subtitle: desc,
    discountDesc: desc,
    amount: value.amount,
    amountText: value.valueText,
    valueText: value.valueText,
    valuePrefix: value.valuePrefix,
    minSpend: threshold,
    conditionText: threshold ? `满 ${threshold} 元可用` : (desc || '无门槛'),
    merchantName: pick(coupon, ['merchantName', 'shopName'], merchant.name || '合作商家'),
    merchantId: pick(coupon, ['merchantId'], merchant.id || ''),
    status: pick(coupon, ['status', 'couponStatus'], 'UNUSED'),
    statusText: fmt.couponStatusLabel(pick(coupon, ['status', 'couponStatus'], 'UNUSED')),
    expireTime: pick(coupon, ['expireTime', 'expiresAt', 'validEnd', 'endTime', 'expireAt'], ''),
    startTime: pick(coupon, ['startTime', 'validStart'], ''),
    code: pick(coupon, ['code', 'couponCode'], ''),
    claimed: !!(coupon.claimed || coupon.isClaimed),
    distance: pick(coupon, ['distance', 'distanceKm'], ''),
    spotId: pick(coupon, ['spotId'], ''),
    jumpAppId: pick(coupon, ['jumpAppId', 'jump_app_id'], ''),
    jumpPath: pick(coupon, ['jumpPath', 'jump_path'], ''),
    claimRadiusM: num(pick(coupon, ['claimRadiusM', 'claim_radius_m'], 1000), 1000),
    raw: coupon
  }
}

function normalizeNotification(raw) {
  const item = raw || {}
  return {
    id: pick(item, ['id', 'notificationId'], ''),
    title: pick(item, ['title', 'subject'], '巷游通知'),
    content: pick(item, ['content', 'message', 'body'], ''),
    type: pick(item, ['type', 'category'], 'SYSTEM'),
    read: !!(item.read || item.isRead || item.readFlag),
    createdAt: pick(item, ['createdAt', 'createTime', 'sendTime'], ''),
    raw: item
  }
}

function normalizePlan(raw) {
  const plan = raw || {}
  const price = num(pick(plan, ['price', 'salePrice', 'amount'], 0), 0)
  let benefits = pick(plan, ['benefits', 'privileges', 'rights'], [])
  if (!Array.isArray(benefits)) benefits = String(benefits || '').split(/[·、,，]/)
  if (!benefits.length) benefits = String(pick(plan, ['perks', 'description', 'desc', 'subtitle'], '')).split(/[·、,，]/)
  benefits = array(benefits).map((item) => String(item).trim()).filter(Boolean)
  return {
    id: pick(plan, ['id', 'planId'], ''),
    name: pick(plan, ['name', 'planName', 'title'], '巷游会员'),
    price,
    priceText: fmt.formatPrice(price, false),
    originalPrice: num(pick(plan, ['originalPrice', 'originPrice', 'marketPrice'], 0), 0),
    durationDays: num(pick(plan, ['durationDays', 'days', 'validDays'], 30), 30),
    description: pick(plan, ['description', 'desc', 'subtitle', 'perks'], ''),
    benefits,
    badge: pick(plan, ['badge', 'tag', 'label'], ''),
    recommended: !!(plan.recommended || plan.hot || plan.defaultPlan),
    raw: plan
  }
}

function normalizeCredit(data) {
  const credit = data || {}
  return {
    score: num(pick(credit, ['creditScore', 'score', 'credit'], 100), 100),
    level: pick(credit, ['level', 'levelName', 'creditLevel'], '良好'),
    frozen: num(pick(credit, ['frozenScore', 'frozen', 'frozenCredit', 'creditFrozen'], 0), 0),
    available: num(pick(credit, ['available', 'availableCredit'], 0), 0),
    canCreateTeam: credit.canCreateTeam !== undefined ? !!credit.canCreateTeam : num(pick(credit, ['creditScore', 'score', 'credit'], 100), 100) >= 80,
    canJoinTeam: credit.canJoinTeam !== undefined ? !!credit.canJoinTeam : true,
    nextLevelScore: num(pick(credit, ['nextLevelScore'], 120), 120),
    permissions: credit.permissions || {},
    logs: array(pick(credit, ['logs', 'records'], [])),
    raw: credit
  }
}

function normalizeStats(data) {
  const stats = data || {}
  return {
    footprints: num(pick(stats, ['footprints', 'footprintCount', 'checkinCount', 'checkins'], 0), 0),
    posts: num(pick(stats, ['posts', 'postCount', 'dynamicCount'], 0), 0),
    likes: num(pick(stats, ['likes', 'likeCount', 'receivedLikes', 'praiseCount'], 0), 0),
    teams: num(pick(stats, ['teams', 'teamCount', 'joinTeamCount'], 0), 0),
    routes: num(pick(stats, ['routes', 'routeCount'], 0), 0),
    coupons: num(pick(stats, ['coupons', 'couponCount'], 0), 0),
    favorites: num(pick(stats, ['favorites', 'favoriteCount', 'collectCount'], 0), 0),
    raw: stats
  }
}

function normalizeFootprint(data) {
  const payload = data || {}
  const pointsRaw = pick(payload, ['points', 'markers', 'footprints', 'records', 'locations'], [])
  const points = array(pointsRaw).map((p, i) => {
    const point = p || {}
    return {
      id: pick(point, ['id', 'checkinId', 'spotId'], `point-${i}`),
      latitude: num(pick(point, ['latitude', 'lat'], 0), 0),
      longitude: num(pick(point, ['longitude', 'lng', 'lon'], 0), 0),
      name: pick(point, ['name', 'spotName', 'routeTitle', 'title'], '打卡点'),
      address: pick(point, ['address', 'location'], ''),
      routeId: pick(point, ['routeId'], ''),
      routeTitle: pick(point, ['routeTitle', 'routeName'], ''),
      image: fmt.resolveImage(pick(point, ['image', 'cover', 'imageUrl', 'coverUrl'], ''), '', ''),
      createdAt: pick(point, ['createdAt', 'checkinTime', 'checkedAt', 'time', 'createTime'], ''),
      distance: pick(point, ['distance'], '')
    }
  }).filter((p) => p.latitude && p.longitude)
  const colors = ['#1F4E3DCC', '#E66A3CCC', '#4E7A8ACC', '#8A6D3BCC', '#6B5B8ACC']
  const routeGroups = array(pick(payload, ['routes', 'routeGroups', 'lines'], [])).map((group, index) => {
    const groupPoints = array(group.points).map((p) => ({
      latitude: num(p.lat, 0),
      longitude: num(p.lng, 0),
      name: p.name || '',
      createdAt: p.checkedAt || ''
    })).filter((p) => p.latitude && p.longitude)
    return {
      id: group.routeId || group.id || index,
      title: group.title || group.routeTitle || '城市漫游',
      cover: fmt.resolveImage(group.coverUrl || group.cover || '', '', ''),
      points: groupPoints,
      color: colors[index % colors.length]
    }
  }).filter((g) => g.points.length)
  let polyline = pick(payload, ['polyline', 'lines', 'path'], [])
  if (!Array.isArray(polyline) || !polyline.length) {
    polyline = points.map((p) => ({ latitude: p.latitude, longitude: p.longitude }))
  }
  const polylines = routeGroups.length
    ? routeGroups.filter((g) => g.points.length > 1).map((g) => ({
      points: g.points.map((p) => ({ latitude: p.latitude, longitude: p.longitude })),
      color: g.color,
      width: 4,
      arrowLine: true,
      borderColor: '#F7F3E8',
      borderWidth: 1
    }))
    : (polyline.length > 1 ? [{
      points: polyline,
      color: '#1F4E3DAA',
      width: 4,
      arrowLine: true,
      borderColor: '#F7F3E8',
      borderWidth: 1
    }] : [])
  return {
    points,
    routeGroups,
    polyline,
    polylines,
    totalDistance: pick(payload, ['totalDistance', 'distance'], ''),
    cityCount: pick(payload, ['cityCount', 'cities'], ''),
    raw: payload
  }
}

module.exports = {
  pick,
  num,
  array,
  pageData,
  normalizeUser,
  normalizeSpot,
  normalizeRoute,
  normalizeTeam,
  normalizeTeamMember,
  normalizePost,
  normalizeComment,
  normalizeCoupon,
  normalizeNotification,
  normalizePlan,
  normalizeCredit,
  normalizeStats,
  normalizeFootprint
}
