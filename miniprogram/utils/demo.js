function offsetISO(days, hour, minute) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  if (hour !== undefined) d.setHours(hour, minute || 0, 0, 0)
  const pad = (n) => (n < 10 ? `0${n}` : n)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`
}

function past(value) {
  return offsetISO(-value, 10, 20)
}

const interests = [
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

const routes = [
  {
    id: 1,
    title: '西湖漫行',
    subtitle: '从断桥到孤山，收集一湖柔软的落日',
    description: '沿着白堤慢慢走，湖风会把城市的噪音吹散。这条路线避开了最拥挤的主路，串联断桥、平湖秋月与西泠印社，在黄昏前抵达孤山。适合第一次认识杭州，也适合一个人重新认识杭州。',
    city: '杭州',
    district: '西湖区',
    cover: 'local://assets/images/covers/route-1.jpg',
    distance: 3.8,
    duration: 95,
    calories: 216,
    difficulty: '轻松',
    tags: ['湖景', '历史建筑', '摄影'],
    reason: '你偏爱湖景与老建筑，今天 18:20 的日落正好落在白堤尽头',
    favorite: true,
    favoriteCount: 286,
    viewCount: 1240,
    checkinCount: 468,
    hotScore: 980,
    rank: 1,
    spots: [
      { id: 11, name: '断桥残雪', description: '从北山街拐入白堤，湖面第一眼就铺开。', latitude: 30.2587, longitude: 120.1518 },
      { id: 12, name: '白堤', description: '一条最适合放慢脚步的长堤，柳枝低垂。', latitude: 30.2570, longitude: 120.1480 },
      { id: 13, name: '平湖秋月', description: '临湖平台，傍晚的光线像一层薄金。', latitude: 30.2545, longitude: 120.1435 },
      { id: 14, name: '孤山', description: '转身进入林荫，城市的喧闹忽然消失。', latitude: 30.2538, longitude: 120.1400 },
      { id: 15, name: '西泠印社', description: '石刻与庭院藏在山腰，值得留二十分钟。', latitude: 30.2528, longitude: 120.1367 }
    ]
  },
  {
    id: 2,
    title: '外滩来信',
    subtitle: '穿行万国建筑，看黄浦江把夜色点亮',
    description: '从外白渡桥出发，沿圆明园路、南京东路一路走到外滩观景台。老建筑的立面、橱窗与江面游船构成一部缓慢放映的旧电影。建议下午四点后出发，把白天与夜景一起收进相机。',
    city: '上海',
    district: '黄浦区',
    cover: 'local://assets/images/covers/route-2.jpg',
    distance: 3.2,
    duration: 80,
    calories: 184,
    difficulty: '轻松',
    tags: ['历史建筑', '建筑美学', '摄影'],
    reason: '近期你收藏了 3 条建筑主题路线，这条的夜景评分很高',
    favoriteCount: 342,
    viewCount: 1680,
    checkinCount: 521,
    hotScore: 930,
    rank: 2,
    spots: [
      { id: 21, name: '外白渡桥', description: '钢桥与苏州河交汇，是外滩故事的开场。', latitude: 31.2448, longitude: 121.4863 },
      { id: 22, name: '圆明园路', description: '深色砖墙与拱廊，适合拍一组黑白照片。', latitude: 31.2422, longitude: 121.4858 },
      { id: 23, name: '南京东路', description: '从旧里弄走向繁华街口，感受城市的速度差。', latitude: 31.2397, longitude: 121.4840 },
      { id: 24, name: '和平饭店', description: '绿色铜顶是外滩最优雅的天际线。', latitude: 31.2380, longitude: 121.4880 },
      { id: 25, name: '外滩观景台', description: '等一场整点灯光，把江风与汽笛留在耳边。', latitude: 31.2360, longitude: 121.4900 }
    ]
  },
  {
    id: 3,
    title: '运河慢步',
    subtitle: '拱宸桥下的旧时光，藏着杭州的烟火气',
    description: '从拱宸桥西出发，沿着运河经过小河直街、大兜路，最后在香积寺收尾。沿途有旧仓库、木门小店和临水茶馆，适合周末留出半日，不赶时间地走。',
    city: '杭州',
    district: '拱墅区',
    cover: 'local://assets/images/covers/route-3.jpg',
    distance: 4.6,
    duration: 120,
    calories: 268,
    difficulty: '轻松',
    tags: ['市井烟火', '历史建筑', '咖啡'],
    reason: '离你当前位置 2.4km，本周六有运河手作市集',
    favoriteCount: 198,
    viewCount: 890,
    checkinCount: 276,
    hotScore: 850,
    rank: 3,
    spots: [
      { id: 31, name: '拱宸桥', description: '站在桥心看货船经过，运河的日常刚刚开始。', latitude: 30.3197, longitude: 120.1416 },
      { id: 32, name: '桥西历史街区', description: '白墙木窗与老字号，适合边逛边吃。', latitude: 30.3180, longitude: 120.1395 },
      { id: 33, name: '小河直街', description: '临河小巷，咖啡香从木门缝里飘出来。', latitude: 30.3062, longitude: 120.1320 },
      { id: 34, name: '大兜路', description: '旧粮仓改成的创意街区，傍晚非常安静。', latitude: 30.2960, longitude: 120.1460 },
      { id: 35, name: '香积寺', description: '铜殿映着夕阳，给这段散步一个温柔的句号。', latitude: 30.2938, longitude: 120.1450 }
    ]
  },
  {
    id: 4,
    title: '龙井问茶',
    subtitle: '沿九溪进山，在茶园与溪水之间醒过来',
    description: '一条需要早起的路线。从龙井村出发，经过狮峰山与九溪十八涧，茶田、竹林和溪流会依次出现。路面有少量石阶，建议穿防滑鞋，带一瓶水。',
    city: '杭州',
    district: '西湖区',
    cover: 'local://assets/images/covers/route-4.jpg',
    distance: 5.8,
    duration: 165,
    calories: 386,
    difficulty: '中等',
    tags: ['湖景', '咖啡', '自然徒步'],
    reason: '你最近常看山野路线，这条的茶园段正值最佳观赏期',
    favoriteCount: 224,
    viewCount: 1078,
    checkinCount: 310,
    hotScore: 812,
    rank: 4,
    spots: [
      { id: 41, name: '龙井村', description: '从茶农家门口出发，空气里都是炒茶香。', latitude: 30.2276, longitude: 120.1010 },
      { id: 42, name: '狮峰山', description: '沿石阶上行，层层茶田像绿色的波浪。', latitude: 30.2180, longitude: 120.0970 },
      { id: 43, name: '九溪十八涧', description: '赤脚踩过浅溪，是夏天最快乐的两分钟。', latitude: 30.2050, longitude: 120.1080 },
      { id: 44, name: '满觉陇', description: '桂花季的石板路，连风都是甜的。', latitude: 30.2214, longitude: 120.1245 },
      { id: 45, name: '虎跑', description: '在泉水边歇脚，把山里的凉意带回城。', latitude: 30.2030, longitude: 120.1280 }
    ]
  },
  {
    id: 5,
    title: '梧桐街区',
    subtitle: '从武康大楼出发，拐进上海最松弛的街角',
    description: '一条适合工作日下午的城市散步线。武康大楼、安福路、五原路与永康路串起旧法租界的梧桐树影，沿途独立书店与咖啡店密度极高。不要设终点，看到喜欢的小店就进去。',
    city: '上海',
    district: '徐汇区',
    cover: 'local://assets/images/covers/route-5.jpg',
    distance: 3.5,
    duration: 100,
    calories: 198,
    difficulty: '轻松',
    tags: ['咖啡', '摄影', '艺术'],
    reason: '你的口味标签是「咖啡探店」，这条沿线有 7 家独立小店',
    favoriteCount: 401,
    viewCount: 2011,
    checkinCount: 612,
    hotScore: 895,
    rank: 3,
    spots: [
      { id: 51, name: '武康大楼', description: '船形建筑的转角，永远有人在拍照。', latitude: 31.2055, longitude: 121.4378 },
      { id: 52, name: '安福路', description: '话剧、书店与咖啡，一条街过完周末。', latitude: 31.2110, longitude: 121.4440 },
      { id: 53, name: '五原路', description: '梧桐叶落在老洋房门口，适合慢慢走。', latitude: 31.2119, longitude: 121.4496 },
      { id: 54, name: '永康路', description: '小酒馆在傍晚亮灯，街边椅子刚刚好。', latitude: 31.2120, longitude: 121.4555 },
      { id: 55, name: '襄阳公园', description: '在树荫下坐十分钟，看城市换一口气。', latitude: 31.2148, longitude: 121.4486 }
    ]
  },
  {
    id: 6,
    title: '南山拾光',
    subtitle: '从柳浪闻莺到河坊街，一条南山路的旧日剪影',
    description: '南山路一侧是湖，一侧是美术馆与老宅。午后从柳浪闻莺开始，沿湖走到中国美院，再拐入河坊街吃一碗片儿川。夜晚的南山路有另一种安静。',
    city: '杭州',
    district: '上城区',
    cover: 'local://assets/images/covers/route-6.jpg',
    distance: 3.6,
    duration: 95,
    calories: 205,
    difficulty: '轻松',
    tags: ['艺术', '历史建筑', '市井烟火'],
    reason: '你关注的美术馆本周有新展，顺路即可抵达',
    favoriteCount: 176,
    viewCount: 760,
    checkinCount: 231,
    hotScore: 760,
    rank: 5,
    spots: [
      { id: 61, name: '柳浪闻莺', description: '从湖边柳影里进入南山路。', latitude: 30.2388, longitude: 120.1545 },
      { id: 62, name: '南山路', description: '一侧湖水一侧梧桐，适合不设目的地地走。', latitude: 30.2435, longitude: 120.1550 },
      { id: 63, name: '中国美院', description: '校园外的红墙与展览海报很有街头感。', latitude: 30.2460, longitude: 120.1568 },
      { id: 64, name: '潘天寿故居', description: '藏在巷子里的旧宅，安静得像一页书。', latitude: 30.2490, longitude: 120.1580 },
      { id: 65, name: '河坊街', description: '用一份定胜糕和一碗面结束这段路。', latitude: 30.2470, longitude: 120.1690 }
    ]
  },
  {
    id: 7,
    title: '苏河旧梦',
    subtitle: '仓库、桥梁与河流，读懂上海的工业侧脸',
    description: '从四行仓库出发，沿苏州河北岸经过苏河湾、天后宫，最终走到外滩源。这条路线把工业遗产、城市更新与河岸生活放在同一条步行线上，历史密度很高。',
    city: '上海',
    district: '静安区',
    cover: 'local://assets/images/covers/route-7.jpg',
    distance: 4.1,
    duration: 110,
    calories: 238,
    difficulty: '中等',
    tags: ['历史建筑', '工业风', '摄影'],
    reason: '你常在工作日傍晚散步，这条河岸路线人少、风大',
    favoriteCount: 147,
    viewCount: 640,
    checkinCount: 191,
    hotScore: 702,
    rank: 6,
    spots: [
      { id: 71, name: '四行仓库', description: '弹孔墙前停留片刻，城市的记忆很具体。', latitude: 31.2480, longitude: 121.4590 },
      { id: 72, name: '苏河湾', description: '旧仓库与新绿地并置，适合观察城市更新。', latitude: 31.2455, longitude: 121.4700 },
      { id: 73, name: '天后宫', description: '戏台与木构在河岸边安静展开。', latitude: 31.2440, longitude: 121.4720 },
      { id: 74, name: '邮政博物馆', description: '绿色穹顶与河景同框，是苏河最经典的画面。', latitude: 31.2460, longitude: 121.4800 },
      { id: 75, name: '外滩源', description: '从旧上海走向新天际线，散步在此收束。', latitude: 31.2425, longitude: 121.4890 }
    ]
  },
  {
    id: 8,
    title: '西溪且留下',
    subtitle: '摇橹船、芦苇荡与一场不赶时间的湿地散步',
    description: '西溪湿地北门进入，经蒋村慢生活街区、深潭口与河渚街，最后抵达洪园。水网密布，建议预留半天，乘坐一段摇橹船再步行，体验会更完整。',
    city: '杭州',
    district: '西湖区',
    cover: 'local://assets/images/covers/route-8.jpg',
    distance: 6.2,
    duration: 180,
    calories: 410,
    difficulty: '中等',
    tags: ['湖景', '自然徒步', '市井烟火'],
    reason: '周末适合去有风的地方，这条湿地路线的负氧离子很高',
    favoriteCount: 132,
    viewCount: 580,
    checkinCount: 170,
    hotScore: 688,
    rank: 7,
    spots: [
      { id: 81, name: '西溪湿地北门', description: '从城市道路走进芦苇与水杉的领地。', latitude: 30.2860, longitude: 120.0650 },
      { id: 82, name: '蒋村慢生活街区', description: '早餐铺与茶馆还保留着老街节奏。', latitude: 30.2790, longitude: 120.0610 },
      { id: 83, name: '深潭口', description: '水岸开阔，摇橹船从芦苇深处划出。', latitude: 30.2660, longitude: 120.0610 },
      { id: 84, name: '河渚街', description: '买一块芡实糕，在临水长凳上坐一会儿。', latitude: 30.2680, longitude: 120.0540 },
      { id: 85, name: '洪园', description: '园林与湿地相接，落日时最像一幅画。', latitude: 30.2560, longitude: 120.0450 }
    ]
  }
]

const users = [
  { id: 901, nickname: '阿岚', avatar: '', city: '杭州', bio: '在湖边等风来。周末常驻西湖，欢迎一起走路。', creditScore: 112, level: '优秀' },
  { id: 902, nickname: '小满', avatar: '', city: '杭州', bio: '咖啡与胶片相机爱好者。', creditScore: 106, level: '优秀' },
  { id: 903, nickname: '野柚', avatar: '', city: '上海', bio: '建筑系毕业，喜欢读城市的立面。', creditScore: 100, level: '良好' },
  { id: 904, nickname: '木木', avatar: '', city: '杭州', bio: '慢慢走，慢慢看。', creditScore: 98, level: '良好' },
  { id: 905, nickname: '一页', avatar: '', city: '上海', bio: '城市散步与黑胶唱片。', creditScore: 104, level: '优秀' }
]

const teams = [
  {
    id: 101,
    title: '西湖日落散步局 · 本周六',
    routeId: 1,
    route: routes[0],
    status: 'RECRUITING',
    startTime: offsetISO(3, 16, 30),
    meetingPoint: '断桥北山街入口',
    meetingLat: 30.2587,
    meetingLng: 120.1518,
    maxMembers: 8,
    currentMembers: 5,
    description: '不赶路，沿白堤慢慢走到孤山看日落。结束后可以一起去北山街喝一杯热饮。请穿舒服的鞋，迟到 15 分钟以上请在群里说一声。',
    contractCredit: 10,
    leader: users[0],
    members: [users[0], users[1], users[2], users[3], users[4]],
    isLeader: true,
    isMember: true,
    applications: [
      { id: 911, nickname: '小鹿', avatar: '', creditScore: 102, message: '想拍落日，会带胶片相机！', status: 'PENDING', createdAt: past(0) },
      { id: 912, nickname: '远山', avatar: '', creditScore: 96, message: '第一次参加，可以带路吗？', status: 'PENDING', createdAt: past(1) }
    ]
  },
  {
    id: 102,
    title: '梧桐区咖啡地图半日游',
    routeId: 5,
    route: routes[4],
    status: 'ONGOING',
    startTime: offsetISO(0, 14, 0),
    meetingPoint: '武康大楼楼下',
    meetingLat: 31.2055,
    meetingLng: 121.4378,
    maxMembers: 6,
    currentMembers: 6,
    description: '从武康大楼一路走到永康路，沿途挑 3 家咖啡店坐坐。AA 制，边走边聊，不设固定议程。',
    contractCredit: 10,
    leader: users[2],
    members: [users[2], users[4], users[1]],
    isLeader: false,
    isMember: false
  },
  {
    id: 103,
    title: '运河边的手作市集',
    routeId: 3,
    route: routes[2],
    status: 'FINISHED',
    startTime: offsetISO(-5, 10, 0),
    meetingPoint: '拱宸桥西广场',
    meetingLat: 30.3197,
    meetingLng: 120.1416,
    maxMembers: 10,
    currentMembers: 7,
    description: '逛桥西历史街区与运河手作市集，顺便完成路线打卡。已顺利结束，感谢每一位同行的小伙伴。',
    contractCredit: 10,
    leader: users[1],
    members: [users[1], users[0], users[3], users[4]],
    isLeader: false,
    isMember: true,
    canReview: true
  }
]

const posts = [
  {
    id: 201,
    content: '今天在西湖边走到断桥，风把湖面吹出一层细碎的银光。原来杭州最好的季节，是愿意慢下来的时候。',
    images: ['local://assets/images/covers/route-1.jpg', 'local://assets/images/covers/route-4.jpg'],
    user: users[1],
    topic: '春日漫游',
    routeId: 1,
    routeTitle: '西湖漫行',
    likeCount: 128,
    liked: false,
    commentCount: 18,
    repostCount: 6,
    createdAt: past(0)
  },
  {
    id: 202,
    content: '武康大楼的转角永远有人在拍照，但拐进安福路之后，整条街突然安静下来。推荐下午四点去，梧桐叶会发光。',
    images: ['local://assets/images/covers/route-5.jpg'],
    user: users[2],
    topic: '摄影',
    routeId: 5,
    routeTitle: '梧桐街区',
    likeCount: 96,
    liked: true,
    commentCount: 12,
    repostCount: 4,
    createdAt: past(1)
  },
  {
    id: 203,
    content: '运河边的市集捡到一只很丑但很喜欢的小陶杯。散步的快乐，大概就是允许自己偏离原定路线。',
    images: ['local://assets/images/covers/route-3.jpg'],
    user: users[3],
    topic: '市井烟火',
    routeId: 3,
    routeTitle: '运河慢步',
    likeCount: 74,
    liked: false,
    commentCount: 9,
    repostCount: 2,
    createdAt: past(2)
  },
  {
    id: 204,
    content: '九溪的水比想象中凉。走到一半下起小雨，茶田的味道被雨一冲，整座山都醒了。',
    images: ['local://assets/images/covers/route-4.jpg', 'local://assets/images/covers/route-8.jpg'],
    user: users[0],
    topic: '自然观察',
    routeId: 4,
    routeTitle: '龙井问茶',
    likeCount: 156,
    liked: false,
    commentCount: 23,
    repostCount: 11,
    createdAt: past(3)
  },
  {
    id: 205,
    content: '外滩的灯亮起来之前，江面是灰蓝色的。和平饭店的绿色屋顶像一枚旧邮票，贴在城市的黄昏上。',
    images: ['local://assets/images/covers/route-2.jpg'],
    user: users[4],
    topic: '摄影',
    routeId: 2,
    routeTitle: '外滩来信',
    likeCount: 203,
    liked: true,
    commentCount: 31,
    repostCount: 15,
    createdAt: past(4)
  },
  {
    id: 206,
    content: '周末组队完成！六个人从陌生人变成了一起点奶茶的朋友。下次想挑战西溪，有人一起吗？',
    images: [],
    user: users[0],
    topic: '找搭子',
    routeId: 8,
    routeTitle: '西溪且留下',
    likeCount: 61,
    liked: false,
    commentCount: 14,
    repostCount: 3,
    createdAt: past(5)
  }
]

const comments = [
  { id: 301, content: '这张的光线太好看了，请问是几点拍的？', user: users[2], createdAt: past(0) },
  { id: 302, content: '同款路线！白堤尽头那棵柳树一定要停下来看。', user: users[0], createdAt: past(0) },
  { id: 303, content: '已收藏，周末就去。', user: users[4], createdAt: past(1) }
]

const coupons = [
  { id: 401, title: '湖畔咖啡 8 折券', subtitle: '断桥店 · 手冲咖啡可用', discountAmount: 8, minSpend: 30, merchantName: '湖畔咖啡', status: 'UNUSED', expireTime: offsetISO(20, 23, 59), code: 'XY2026A8', spotId: 11 },
  { id: 402, title: '运河茶点满减券', subtitle: '桥西历史街区 · 全场通用', discountAmount: 15, minSpend: 68, merchantName: '桥西茶事', status: 'UNUSED', expireTime: offsetISO(12, 23, 59), code: 'XY2026B3', spotId: 32 },
  { id: 403, title: '梧桐书店 9 折券', subtitle: '安福路店 · 图书与文创', discountAmount: 10, minSpend: 50, merchantName: '梧桐书店', status: 'USED', expireTime: offsetISO(8, 23, 59), code: 'XY2026C1', spotId: 52 },
  { id: 404, title: '龙井茶席体验券', subtitle: '龙井村 · 双人茶席', discountAmount: 30, minSpend: 128, merchantName: '山间茶舍', status: 'UNUSED', expireTime: offsetISO(30, 23, 59), code: 'XY2026D6', spotId: 41 },
  { id: 405, title: '西溪摇橹船立减券', subtitle: '深潭口码头 · 单程可用', discountAmount: 20, minSpend: 100, merchantName: '西溪文旅', status: 'EXPIRED', expireTime: offsetISO(-2, 23, 59), code: 'XY2026E9', spotId: 83 }
]

const membershipPlans = [
  { id: 1, name: '巷游月卡', price: 12, originalPrice: 18, durationDays: 30, description: '适合偶尔出发的你', benefits: ['组队不限次', '会员专属标识', '每月 2 张路线券'], badge: '轻量体验' },
  { id: 2, name: '巷游季卡', price: 30, originalPrice: 54, durationDays: 90, description: '把周末交给城市', benefits: ['组队不限次', '会员专属标识', '每月 5 张路线券', '优先报名热门路线'], badge: '最多人选', recommended: true },
  { id: 3, name: '巷游年卡', price: 98, originalPrice: 216, durationDays: 365, description: '一整年的散步计划', benefits: ['组队不限次', '会员专属标识', '每月 8 张路线券', '优先报名热门路线', '年度限定周边'], badge: '一年之约' }
]

const notifications = [
  { id: 501, title: '你的组队申请已通过', content: '「西湖日落散步局 · 本周六」队长阿岚通过了你的申请，记得准时到断桥集合。', type: 'TEAM', read: false, createdAt: past(0) },
  { id: 502, title: '附近有一张新券', content: '断桥附近的「湖畔咖啡」送出了一张 8 折券，打卡后即可领取。', type: 'COUPON', read: false, createdAt: past(1) },
  { id: 503, title: '路线打卡完成', content: '你已完成「西湖漫行」的 5 个途经点，共收获 216 kcal 与 1 枚足迹印章。', type: 'CHECKIN', read: true, createdAt: past(2) },
  { id: 504, title: '社区互动提醒', content: '小满赞了你的动态「运河边的风」，去看看大家的评论吧。', type: 'COMMUNITY', read: true, createdAt: past(4) }
]

const checkinProgress = {
  routeId: 1,
  routeTitle: '西湖漫行',
  total: 5,
  checked: 2,
  spots: routes[0].spots.map((spot, index) => Object.assign({}, spot, {
    checked: index < 2,
    checkinTime: index < 2 ? past(0) : ''
  }))
}

const footprintMap = {
  points: [
    { id: 601, latitude: 30.2587, longitude: 120.1518, name: '断桥残雪', routeId: 1, routeTitle: '西湖漫行', createdAt: past(2) },
    { id: 602, latitude: 30.2570, longitude: 120.1480, name: '白堤', routeId: 1, routeTitle: '西湖漫行', createdAt: past(2) },
    { id: 603, latitude: 30.2545, longitude: 120.1435, name: '平湖秋月', routeId: 1, routeTitle: '西湖漫行', createdAt: past(2) },
    { id: 604, latitude: 31.2448, longitude: 121.4863, name: '外白渡桥', routeId: 2, routeTitle: '外滩来信', createdAt: past(5) },
    { id: 605, latitude: 31.2422, longitude: 121.4858, name: '圆明园路', routeId: 2, routeTitle: '外滩来信', createdAt: past(5) },
    { id: 606, latitude: 30.3197, longitude: 120.1416, name: '拱宸桥', routeId: 3, routeTitle: '运河慢步', createdAt: past(9) }
  ],
  routes: [
    { routeId: 1, title: '西湖漫行', points: [
      { name: '断桥残雪', lat: 30.2587, lng: 120.1518, checkedAt: past(2) },
      { name: '白堤', lat: 30.2570, lng: 120.1480, checkedAt: past(2) },
      { name: '平湖秋月', lat: 30.2545, lng: 120.1435, checkedAt: past(2) }
    ] },
    { routeId: 2, title: '外滩来信', points: [
      { name: '外白渡桥', lat: 31.2448, lng: 121.4863, checkedAt: past(5) },
      { name: '圆明园路', lat: 31.2422, lng: 121.4858, checkedAt: past(5) }
    ] },
    { routeId: 3, title: '运河慢步', points: [
      { name: '拱宸桥', lat: 30.3197, lng: 120.1416, checkedAt: past(9) }
    ] }
  ],
  totalDistance: 23.6,
  cityCount: 2
}

const checkinRecords = [
  { id: 701, spotId: 11, spotName: '断桥残雪', routeId: 1, routeTitle: '西湖漫行', createdAt: past(2), address: '杭州市西湖区北山街' },
  { id: 702, spotId: 12, spotName: '白堤', routeId: 1, routeTitle: '西湖漫行', createdAt: past(2), address: '杭州市西湖区白堤' },
  { id: 703, spotId: 21, spotName: '外白渡桥', routeId: 2, routeTitle: '外滩来信', createdAt: past(5), address: '上海市黄浦区中山东一路' }
]

const topics = [
  { name: '春日漫游', count: 328, color: '#E5CDBB' },
  { name: '摄影', count: 216, color: '#CFDDD3' },
  { name: '市井烟火', count: 164, color: '#E9C8B2' },
  { name: '找搭子', count: 142, color: '#E8DCC7' },
  { name: '自然观察', count: 98, color: '#D3E1CD' }
]

const stats = { footprints: 23, posts: 8, likes: 486, teams: 12, routes: 9, coupons: 4, favorites: 12 }

function filterRoutes(filters) {
  const f = filters || {}
  let list = routes.slice()
  if (f.keyword) {
    const k = String(f.keyword).toLowerCase()
    list = list.filter((r) => (r.title + r.subtitle + r.city + (r.tags || []).join('')).toLowerCase().indexOf(k) > -1)
  }
  if (f.city) list = list.filter((r) => r.city === f.city)
  if (f.tag) list = list.filter((r) => (r.tags || []).indexOf(f.tag) > -1 || r.title.indexOf(f.tag) > -1)
  if (f.difficulty) list = list.filter((r) => r.difficulty === f.difficulty)
  if (f.distance) {
    const max = Number(f.distance)
    list = list.filter((r) => Number(r.distance) <= max)
  }
  if (f.duration) {
    const durationLimit = f.duration === 'short' ? 120 : (f.duration === 'medium' ? 180 : (f.duration === 'long' ? 9999 : Number(f.duration) * 60))
    list = list.filter((r) => Number(r.duration) <= durationLimit)
  }
  return list
}

module.exports = {
  interests,
  routes,
  users,
  teams,
  posts,
  comments,
  coupons,
  membershipPlans,
  notifications,
  checkinProgress,
  footprintMap,
  checkinRecords,
  topics,
  stats,
  filterRoutes,
  offsetISO
}
