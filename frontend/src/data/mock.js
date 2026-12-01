const IMG = {
  westlake: '/covers/westlake.svg',
  wukang: '/covers/wukang.svg',
  creek: '/covers/suzhoucreek.svg',
  longjing: '/covers/longjing.svg',
  tianzifang: '/covers/tianzifang.svg',
  bund: '/covers/bund.svg',
  nanshan: '/covers/nanshan.svg',
  wetland: '/covers/wetland.svg'
}

export const interests = [
  { id: 'architecture', name: '建筑人文', icon: '◫', color: '#1F4E3D' },
  { id: 'lake', name: '湖畔水岸', icon: '≈', color: '#4C7A88' },
  { id: 'photo', name: '城市摄影', icon: '◎', color: '#E66A3C' },
  { id: 'coffee', name: '咖啡小店', icon: '☕', color: '#98704C' },
  { id: 'nature', name: '自然山野', icon: '❧', color: '#5B7C51' },
  { id: 'food', name: '在地美食', icon: '◒', color: '#C88B3A' },
  { id: 'art', name: '艺术展览', icon: '✧', color: '#786A8E' },
  { id: 'night', name: '夜游漫步', icon: '☾', color: '#3D5366' }
]

const routeSeeds = [
  {
    id: 1,
    title: '西湖十景 · 晨雾漫行',
    subtitle: '沿北山街走入一场水墨晨雾',
    city: '杭州',
    district: '西湖区',
    coverUrl: IMG.westlake,
    images: [IMG.westlake, IMG.nanshan, IMG.longjing],
    distance: 4.2,
    duration: 90,
    difficulty: '轻松',
    difficultyKey: 'EASY',
    tags: ['湖畔水岸', '建筑人文', '城市摄影'],
    calories: 268,
    summary: '从断桥残雪出发，沿北山街与苏堤慢慢走。避开人潮，把清晨的湖光、梧桐与远山收进一段不赶时间的散步。',
    description:
      '这是一条为清晨准备的西湖慢行线。北山街的梧桐刚刚醒来，湖面还笼着薄雾，偶尔有晨练的本地人从身边经过。我们在保俶塔下看城市与湖水的分界，在孤山寻找旧时文人留下的痕迹，最后以一碗热气腾腾的片儿川结束。',
    tips: '建议 7:00 前出发，穿舒适步行鞋；雨后石板路较滑；沿途有补给点。',
    rating: 4.9,
    favoriteCount: 1268,
    viewCount: 8920,
    checkinCount: 2360,
    spotCount: 5,
    recommended: true,
    reason: '因为你偏爱「湖畔水岸」与清晨摄影',
    hot: 9860,
    spots: [
      { id: 101, name: '断桥残雪', lat: 30.2591, lng: 120.1487, description: '晨雾里的桥面像被水汽轻轻托起，是西湖最安静的开场。', order: 1, stayMinutes: 10 },
      { id: 102, name: '北山街梧桐道', lat: 30.2615, lng: 120.1471, description: '一边是民国建筑，一边是荷花池，树影把街道切成细碎的金色。', order: 2, stayMinutes: 20 },
      { id: 103, name: '保俶塔', lat: 30.2649, lng: 120.1438, description: '从宝石山脚抬头看塔，城市的轮廓和湖面在此交汇。', order: 3, stayMinutes: 15 },
      { id: 104, name: '孤山公园', lat: 30.2535, lng: 120.1456, description: '穿过西泠桥，梅林与草坪藏着许多安静的角落。', order: 4, stayMinutes: 30 },
      { id: 105, name: '楼外楼·湖畔终点', lat: 30.2508, lng: 120.1441, description: '以一碗片儿川收尾，把早晨的湖风带回日常。', order: 5, stayMinutes: 15 }
    ]
  },
  {
    id: 2,
    title: '武康路 · 梧桐深处',
    subtitle: '在法式屋檐与咖啡香里走一段慢街',
    city: '上海',
    district: '徐汇区',
    coverUrl: IMG.wukang,
    images: [IMG.wukang, IMG.bund, IMG.tianzifang],
    distance: 2.8,
    duration: 75,
    difficulty: '轻松',
    difficultyKey: 'EASY',
    tags: ['建筑人文', '咖啡小店', '城市摄影'],
    calories: 176,
    summary: '武康大楼是起点，也是取景框。钻进安福路、五原路的小巷，在梧桐树影和老公寓的转角处，偶遇一家只卖手冲的小店。',
    description:
      '如果说上海有一条适合反复走的路，武康路一定在名单里。我们不只拍武康大楼，也会绕过游客队伍，去看晾衣杆、旧式门牌和藏在居民楼下的花店。路线节奏很慢，留足拍照和喝咖啡的时间。',
    tips: '周末人流较大，建议工作日上午；部分私人住宅请勿进入；可带一枚胶片相机。',
    rating: 4.8,
    favoriteCount: 2041,
    viewCount: 12580,
    checkinCount: 3210,
    spotCount: 5,
    recommended: true,
    reason: '同频旅行者收藏最多的街巷路线',
    hot: 12800,
    spots: [
      { id: 201, name: '武康大楼', lat: 31.2047, lng: 121.4386, description: '像一艘停泊在街口的船，是最有辨识度的城市剪影。', order: 1, stayMinutes: 15 },
      { id: 202, name: '武康庭', lat: 31.2083, lng: 121.4421, description: '小院里有花店、面包房和晒太阳的猫，适合停下来喝杯咖啡。', order: 2, stayMinutes: 20 },
      { id: 203, name: '巴金故居', lat: 31.2071, lng: 121.4434, description: '一栋安静的花园住宅，墙面上的藤蔓保留着时间的纹理。', order: 3, stayMinutes: 15 },
      { id: 204, name: '安福路小店群', lat: 31.2118, lng: 121.4462, description: '书店、买手店与街边咖啡座，是上海日常生活的一小段横切面。', order: 4, stayMinutes: 20 },
      { id: 205, name: '五原路梧桐角', lat: 31.2129, lng: 121.4438, description: '在梧桐叶的缝隙里看老洋房，光线正好时像电影镜头。', order: 5, stayMinutes: 10 }
    ]
  },
  {
    id: 3,
    title: '苏州河 · 桥影工业记',
    subtitle: '十七座桥，读懂一条河的转身',
    city: '上海',
    district: '静安区',
    coverUrl: IMG.creek,
    images: [IMG.creek, IMG.bund, IMG.wukang],
    distance: 3.6,
    duration: 100,
    difficulty: '适中',
    difficultyKey: 'MODERATE',
    tags: ['建筑人文', '水岸', '城市摄影'],
    calories: 224,
    summary: '从四行仓库出发，沿苏州河北岸向东。仓库、厂房和新建步道叠在一起，旧上海的工业记忆在水面上慢慢显影。',
    description:
      '这条路线适合喜欢城市更新与工业遗存的人。苏州河沿岸的步道已经贯通，但每一段都有自己的性格：有些地方安静得只剩水声，有些转角又能看到密集的住宅和晾衣架。我们在桥与桥之间行走，也在不同年代的上海之间穿行。',
    tips: '全程沿河步道，部分路段无遮阴；傍晚光线更柔和；可顺路去河南路桥看夜景。',
    rating: 4.7,
    favoriteCount: 921,
    viewCount: 6420,
    checkinCount: 1450,
    spotCount: 5,
    recommended: true,
    reason: '适合你收藏的工业建筑主题',
    hot: 7540,
    spots: [
      { id: 301, name: '四行仓库', lat: 31.2442, lng: 121.4666, description: '弹孔墙与河岸并置，历史在城市的立面上留下粗粝的注脚。', order: 1, stayMinutes: 25 },
      { id: 302, name: '浙江路桥', lat: 31.2422, lng: 121.4728, description: '百年钢桥横跨水面，桥身的铆钉在阳光下像小小的星。', order: 2, stayMinutes: 10 },
      { id: 303, name: '苏州河梦清园', lat: 31.2451, lng: 121.4462, description: '拐进绿地，芦苇和亲水平台把城市的噪音隔在外面。', order: 3, stayMinutes: 20 },
      { id: 304, name: 'M50 创意园', lat: 31.2448, lng: 121.4392, description: '旧纺织厂里的画廊与工作室，粗粝墙面和当代艺术互相照亮。', order: 4, stayMinutes: 30 },
      { id: 305, name: '昌化路桥日落点', lat: 31.2441, lng: 121.4504, description: '站在桥上往东看，落日把河面染成一条温暖的金带。', order: 5, stayMinutes: 15 }
    ]
  },
  {
    id: 4,
    title: '龙井茶山 · 九溪问茶',
    subtitle: '从茶垄走到溪谷，闻一整个春天的香气',
    city: '杭州',
    district: '西湖区',
    coverUrl: IMG.longjing,
    images: [IMG.longjing, IMG.wetland, IMG.westlake],
    distance: 5.0,
    duration: 150,
    difficulty: '进阶',
    difficultyKey: 'HARD',
    tags: ['自然山野', '茶文化', '徒步'],
    calories: 368,
    summary: '从龙井村出发，沿茶山小径走到九溪十八涧。上坡不多，但一路都是绿色，适合留出半日慢慢走。',
    description:
      '想离西湖的人潮远一点，就往茶山里走。龙井村的茶农早早开始炒茶，九溪的水声在竹林后忽远忽近。路线包含几段石阶和土路，雨后会有青苔，需要一双抓地力好的鞋。终点在溪边，夏天可以脱鞋踩水。',
    tips: '建议结伴出行；穿防滑鞋，带 1L 水；雨天路滑，部分小径可能封闭。',
    rating: 4.8,
    favoriteCount: 1102,
    viewCount: 7130,
    checkinCount: 1870,
    spotCount: 5,
    recommended: false,
    reason: '',
    hot: 8230,
    spots: [
      { id: 401, name: '龙井村', lat: 30.2216, lng: 120.1052, description: '茶香从路边的人家飘出来，清晨的村子还带着山里的凉意。', order: 1, stayMinutes: 20 },
      { id: 402, name: '茶山观景台', lat: 30.2189, lng: 120.1011, description: '一层层茶垄顺着山势铺开，远处是淡淡的湖影。', order: 2, stayMinutes: 20 },
      { id: 403, name: '九溪烟树', lat: 30.2054, lng: 120.1128, description: '溪水从石间穿过，水汽与树影把光线变得很轻。', order: 3, stayMinutes: 30 },
      { id: 404, name: '九溪十八涧', lat: 30.2006, lng: 120.1164, description: '石步道一段段跨过溪水，夏天走进来最舒服。', order: 4, stayMinutes: 40 },
      { id: 405, name: '溪畔茶室', lat: 30.1987, lng: 120.1191, description: '用一杯龙井和一块桂花糕，给山路收一个温柔的尾。', order: 5, stayMinutes: 20 }
    ]
  },
  {
    id: 5,
    title: '田子坊 · 弄堂微光',
    subtitle: '不出主街，拐进石库门的烟火日常',
    city: '上海',
    district: '黄浦区',
    coverUrl: IMG.tianzifang,
    images: [IMG.tianzifang, IMG.wukang, IMG.bund],
    distance: 1.5,
    duration: 55,
    difficulty: '轻松',
    difficultyKey: 'EASY',
    tags: ['弄堂里弄', '在地美食', '手作'],
    calories: 96,
    summary: '一条适合下班后走走的短路线。穿过石库门弄堂，找手作小店和街坊小馆，在城市的缝隙里吃一顿慢饭。',
    description:
      '田子坊的主街总是热闹，但真正有趣的，是那些拐进去才能看到的支弄。窗户里晾着衣服，楼下是修鞋铺，再往前三步又是一间独立画廊。路线不长，适合搭配一顿晚饭和一次没有目的的闲逛。',
    tips: '建议傍晚前往；小巷狭窄，注意避让居民；部分店铺周一休息。',
    rating: 4.6,
    favoriteCount: 780,
    viewCount: 5260,
    checkinCount: 1120,
    spotCount: 4,
    recommended: true,
    reason: '你关注的「在地美食」有新路线',
    hot: 6810,
    spots: [
      { id: 501, name: '泰康路入口', lat: 31.2076, lng: 121.4688, description: '从热闹的街口拐入，城市的音量慢慢降下来。', order: 1, stayMinutes: 5 },
      { id: 502, name: '石库门弄堂', lat: 31.2081, lng: 121.4694, description: '红砖墙、木窗框和窄窄的天空，构成老上海的生活切片。', order: 2, stayMinutes: 20 },
      { id: 503, name: '手作工坊', lat: 31.2079, lng: 121.4701, description: '看师傅做一枚皮具或一只陶杯，时间在这里变慢。', order: 3, stayMinutes: 15 },
      { id: 504, name: '弄堂小馆', lat: 31.2073, lng: 121.4697, description: '点一份葱油拌面和炸猪排，坐在窗边看人来人往。', order: 4, stayMinutes: 15 }
    ]
  },
  {
    id: 6,
    title: '外滩 · 万国建筑黄昏线',
    subtitle: '等一场灯亮，看老建筑披上金色',
    city: '上海',
    district: '黄浦区',
    coverUrl: IMG.bund,
    images: [IMG.bund, IMG.creek, IMG.wukang],
    distance: 2.4,
    duration: 70,
    difficulty: '轻松',
    difficultyKey: 'EASY',
    tags: ['建筑人文', '夜游漫步', '城市摄影'],
    calories: 154,
    summary: '傍晚从外白渡桥开始，沿外滩历史建筑群向南。在蓝调时刻看灯一盏盏亮起，把黄浦江的夜色留在身后。',
    description:
      '外滩人人都会去，但黄昏的路线值得认真设计。先在苏州河口看外白渡桥的钢架，再沿中山东一路逐栋辨认那些老银行大楼的立面。等天色变成深蓝，陆家嘴的灯亮起来，你会明白为什么这座城市总让人想再走一次。',
    tips: '日落后 30 分钟为最佳蓝调时刻；江边风大，备一件薄外套；避开节假日人流高峰。',
    rating: 4.9,
    favoriteCount: 3120,
    viewCount: 18600,
    checkinCount: 4560,
    spotCount: 5,
    recommended: false,
    reason: '',
    hot: 16200,
    spots: [
      { id: 601, name: '外白渡桥', lat: 31.2441, lng: 121.4881, description: '钢架桥在水面上投下细密的影子，是外滩的开场镜头。', order: 1, stayMinutes: 10 },
      { id: 602, name: '圆明园路', lat: 31.2421, lng: 121.4863, description: '避开主街，红砖与石材建筑在暮色里像旧电影。', order: 2, stayMinutes: 15 },
      { id: 603, name: '和平饭店', lat: 31.2406, lng: 121.4903, description: '绿色铜顶在老建筑群中格外醒目，门廊里还有旧时代的回音。', order: 3, stayMinutes: 10 },
      { id: 604, name: '陈毅广场', lat: 31.2375, lng: 121.4907, description: '在这里等灯亮，江对岸的天际线一点点浮出夜色。', order: 4, stayMinutes: 20 },
      { id: 605, name: '十六铺码头', lat: 31.2286, lng: 121.4951, description: '回望外滩建筑群，灯光像一串落在江边的星。', order: 5, stayMinutes: 15 }
    ]
  },
  {
    id: 7,
    title: '南山路 · 林荫与美术馆',
    subtitle: '在梧桐树影里，和一幅画不期而遇',
    city: '杭州',
    district: '上城区',
    coverUrl: IMG.nanshan,
    images: [IMG.nanshan, IMG.westlake, IMG.tianzifang],
    distance: 3.1,
    duration: 85,
    difficulty: '轻松',
    difficultyKey: 'EASY',
    tags: ['艺术展览', '林荫', '建筑人文'],
    calories: 198,
    summary: '从中国美院南山校区出发，沿南山路走到湖滨。美术馆、书店和梧桐树影，是这条路线最舒服的三个关键词。',
    description:
      '南山路有一种松弛的艺术感。白天可以进美术馆看展，傍晚沿湖散步，夜里再钻进一家小酒馆。路线把几个常设展馆串联起来，也留出随意拐进书店的时间。无需赶场，重点是把眼睛和脚步都放慢。',
    tips: '多数美术馆周一闭馆；部分展览需预约；傍晚可顺路去湖滨看喷泉。',
    rating: 4.7,
    favoriteCount: 643,
    viewCount: 4380,
    checkinCount: 890,
    spotCount: 4,
    recommended: true,
    reason: '根据最近浏览的展览内容推荐',
    hot: 5920,
    spots: [
      { id: 701, name: '中国美院南山校区', lat: 30.2411, lng: 120.1602, description: '校园与街区没有明显边界，艺术从教室里溢到路上。', order: 1, stayMinutes: 15 },
      { id: 702, name: '浙江美术馆', lat: 30.2357, lng: 120.1577, description: '看一场当代展，出来时看树影都觉得像作品。', order: 2, stayMinutes: 35 },
      { id: 703, name: '柳浪闻莺', lat: 30.2378, lng: 120.1535, description: '沿湖的柳树把风分成一丝一丝，适合坐下发呆。', order: 3, stayMinutes: 20 },
      { id: 704, name: '湖滨步行街', lat: 30.2485, lng: 120.1603, description: '在暮色里看人来人往，为一幅画一天的行程收尾。', order: 4, stayMinutes: 15 }
    ]
  },
  {
    id: 8,
    title: '西溪湿地 · 芦苇慢行',
    subtitle: '把周末交给水面、芦苇和一场落日',
    city: '杭州',
    district: '余杭区',
    coverUrl: IMG.wetland,
    images: [IMG.wetland, IMG.longjing, IMG.westlake],
    distance: 4.8,
    duration: 120,
    difficulty: '适中',
    difficultyKey: 'MODERATE',
    tags: ['自然山野', '观鸟', '湿地'],
    calories: 302,
    summary: '从周家村入口进入西溪湿地，走一段人少的水岸线。芦苇、木栈道和偶尔飞过的白鹭，会把周末还原成慢速。',
    description:
      '西溪的美在于留白。路线避开最热闹的核心区域，沿木栈道穿过芦苇荡和柿子树，听水声和鸟鸣。适合带一本书、一瓶水，不追求打卡数量，只在水边坐一会儿。',
    tips: '穿长裤防蚊虫；带望远镜观鸟；下午 4 点后光线最美。',
    rating: 4.6,
    favoriteCount: 512,
    viewCount: 3690,
    checkinCount: 780,
    spotCount: 5,
    recommended: false,
    reason: '',
    hot: 4860,
    spots: [
      { id: 801, name: '周家村入口', lat: 30.2682, lng: 120.0724, description: '从城市的边缘进入湿地，空气里先有了水草的味道。', order: 1, stayMinutes: 10 },
      { id: 802, name: '芦苇荡栈道', lat: 30.2711, lng: 120.0763, description: '风吹过芦苇，整片湿地发出细碎的沙沙声。', order: 2, stayMinutes: 30 },
      { id: 803, name: '柿子树下', lat: 30.2673, lng: 120.0802, description: '秋天会挂满橘红色的小灯笼，是西溪最温柔的角落。', order: 3, stayMinutes: 15 },
      { id: 804, name: '观鸟平台', lat: 30.2631, lng: 120.0827, description: '安静地等一会儿，常常能看见白鹭掠过水面。', order: 4, stayMinutes: 25 },
      { id: 805, name: '落日草坡', lat: 30.2604, lng: 120.0791, description: '坐在草坡上看太阳落下，给慢行画一个句号。', order: 5, stayMinutes: 20 }
    ]
  },
  {
    id: 9,
    title: '馒头山 · 社区烟火',
    subtitle: '走进杭州老社区，吃一碗街坊面',
    city: '杭州',
    district: '上城区',
    coverUrl: IMG.tianzifang,
    images: [IMG.tianzifang, IMG.nanshan, IMG.westlake],
    distance: 1.8,
    duration: 60,
    difficulty: '轻松',
    difficultyKey: 'EASY',
    tags: ['在地美食', '社区', '建筑人文'],
    calories: 116,
    summary: '馒头山社区没有景区滤镜，只有晾衣杆、老面馆和午后打盹的猫。一条真正适合慢慢吃的社区路线。',
    description:
      '这是一条不太像“路线”的路线。从凤凰山脚出发，穿过馒头山的老社区，沿路都是本地人的日常：修车铺门口聊天的大爷、下午才开门的面馆、墙根下晒太阳的猫。我们只安排三个停靠点，把时间留给一碗面。',
    tips: '尊重居民生活，拍照前先征得同意；面馆营业时间以现场为准。',
    rating: 4.5,
    favoriteCount: 322,
    viewCount: 2140,
    checkinCount: 460,
    spotCount: 4,
    recommended: false,
    reason: '',
    hot: 3240,
    spots: [
      { id: 901, name: '凤凰山脚路', lat: 30.2278, lng: 120.1639, description: '从山脚拐进社区，城市的节奏忽然慢下来。', order: 1, stayMinutes: 10 },
      { id: 902, name: '馒头山社区', lat: 30.2293, lng: 120.1657, description: '老房子与新涂鸦挨在一起，是正在生长的社区。', order: 2, stayMinutes: 20 },
      { id: 903, name: '街坊面馆', lat: 30.2271, lng: 120.1668, description: '一碗拌川，一杯凉茶，老板会记得常客的口味。', order: 3, stayMinutes: 20 },
      { id: 904, name: '凤凰山脚日落', lat: 30.2254, lng: 120.1641, description: '从社区抬头看山，晚霞从树缝里落下来。', order: 4, stayMinutes: 10 }
    ]
  },
  {
    id: 10,
    title: '衡山路 · 老洋房夜色',
    subtitle: '树影、路灯和一间开到深夜的唱片店',
    city: '上海',
    district: '徐汇区',
    coverUrl: IMG.wukang,
    images: [IMG.wukang, IMG.bund, IMG.tianzifang],
    distance: 2.6,
    duration: 70,
    difficulty: '轻松',
    difficultyKey: 'EASY',
    tags: ['夜游漫步', '建筑人文', '音乐'],
    calories: 166,
    summary: '入夜后的衡山路更适合散步。老洋房的窗里透出暖光，梧桐树叶在路灯下泛着金边，拐进小店听一张黑胶。',
    description:
      '白天属于游客，夜晚属于散步的人。衡山路的梧桐树很密，路灯从树叶间漏下来，老建筑变成温柔的剪影。路线经过几处历史公寓与小店，最后在一家唱片店停留，听老板放完一面黑胶。',
    tips: '夜间注意车辆；小店营业时间不固定；适合两人同行。',
    rating: 4.6,
    favoriteCount: 488,
    viewCount: 3020,
    checkinCount: 620,
    spotCount: 4,
    recommended: false,
    reason: '',
    hot: 4510,
    spots: [
      { id: 1001, name: '衡山路梧桐道', lat: 31.2086, lng: 121.4464, description: '路灯把梧桐叶照成半透明的金色，风一吹就簌簌作响。', order: 1, stayMinutes: 15 },
      { id: 1002, name: '国际礼拜堂', lat: 31.2069, lng: 121.4447, description: '红砖与尖顶隐在树后，夜晚显得格外安静。', order: 2, stayMinutes: 10 },
      { id: 1003, name: '老洋房街角', lat: 31.2052, lng: 121.4423, description: '窗里透出的暖光，让一栋房子变成了一个故事。', order: 3, stayMinutes: 20 },
      { id: 1004, name: '深夜唱片店', lat: 31.2078, lng: 121.4406, description: '翻一张旧黑胶，让音乐替这条夜路收尾。', order: 4, stayMinutes: 25 }
    ]
  }
]

export const routes = routeSeeds

export const topics = [
  { name: '春日漫游', count: 286, description: '把春天装进每一次出门', color: '#E7EFE7' },
  { name: '城市褶皱', count: 194, description: '走进游客地图之外', color: '#F3E8D8' },
  { name: '巷口咖啡', count: 168, description: '一杯咖啡的距离', color: '#EFE3D9' },
  { name: '落日收藏家', count: 132, description: '黄昏时分的城市', color: '#F5DDD2' },
  { name: '一人散步', count: 98, description: '独自也很好', color: '#E5E9E2' }
]

export const posts = [
  {
    id: 1,
    userId: 5,
    nickname: '林小满',
    avatar: '',
    level: 'Lv.6',
    content:
      '武康大楼往安福路拐的第二个路口，有一整面爬满常春藤的墙。傍晚五点，光刚好落在叶子上，像一块会呼吸的绿丝绒。这条路线走过很多次，还是会在同一个转角停下来。',
    images: [IMG.wukang],
    routeId: 2,
    routeTitle: '武康路 · 梧桐深处',
    topic: '城市褶皱',
    likeCount: 328,
    commentCount: 46,
    repostCount: 12,
    liked: false,
    status: 'PUBLISHED',
    createdAt: '2026-05-18 18:42:00'
  },
  {
    id: 2,
    userId: 6,
    nickname: '周末出走',
    avatar: '',
    level: 'Lv.4',
    content:
      '跟着清晨六点的西湖走了一圈，从断桥到孤山，路上只有跑步的人。原来“淡妆浓抹总相宜”不需要等到晴天，有雾的时候更像一幅没干透的画。',
    images: [IMG.westlake, IMG.nanshan],
    routeId: 1,
    routeTitle: '西湖十景 · 晨雾漫行',
    topic: '春日漫游',
    likeCount: 512,
    commentCount: 73,
    repostCount: 28,
    liked: false,
    status: 'PUBLISHED',
    createdAt: '2026-05-17 09:12:00'
  },
  {
    id: 3,
    userId: 7,
    nickname: '阿盐',
    avatar: '',
    level: 'Lv.5',
    content:
      '九溪的溪水已经暖起来了。脱鞋踩水的那一刻，突然觉得周末被真正打开了。提醒想去的朋友：带防蚊液，石头上真的有青苔。',
    images: [IMG.longjing],
    routeId: 4,
    routeTitle: '龙井茶山 · 九溪问茶',
    topic: '一人散步',
    likeCount: 198,
    commentCount: 21,
    repostCount: 8,
    liked: false,
    status: 'PUBLISHED',
    createdAt: '2026-05-16 16:28:00'
  },
  {
    id: 4,
    userId: 8,
    nickname: '沈知遥',
    avatar: '',
    level: 'Lv.7',
    content:
      '外滩的蓝调时刻比想象中更短。建议从圆明园路绕到和平饭店，再往南到陈毅广场，灯亮起来的那一刻会明白等待的意义。',
    images: [IMG.bund, IMG.creek],
    routeId: 6,
    routeTitle: '外滩 · 万国建筑黄昏线',
    topic: '落日收藏家',
    likeCount: 441,
    commentCount: 58,
    repostCount: 19,
    liked: false,
    status: 'PUBLISHED',
    createdAt: '2026-05-15 19:05:00'
  },
  {
    id: 5,
    userId: 9,
    nickname: '一颗青梅',
    avatar: '',
    level: 'Lv.3',
    content:
      '在田子坊拐错了一个弯，发现一家只做桂花酒酿的小店。老板说这条弄堂他住了四十年，推荐我从泰康路走到建国路，沿路有很多老墙可以拍。',
    images: [IMG.tianzifang],
    routeId: 5,
    routeTitle: '田子坊 · 弄堂微光',
    topic: '巷口咖啡',
    likeCount: 156,
    commentCount: 18,
    repostCount: 6,
    liked: false,
    status: 'PUBLISHED',
    createdAt: '2026-05-14 20:14:00'
  },
  {
    id: 6,
    userId: 10,
    nickname: '岛屿来信',
    avatar: '',
    level: 'Lv.4',
    content:
      '西溪的芦苇还没有全白，但风已经很好听了。走完整条栈道大概两个小时，适合带一本书，在水边的长椅上坐到太阳西斜。',
    images: [IMG.wetland],
    routeId: 8,
    routeTitle: '西溪湿地 · 芦苇慢行',
    topic: '春日漫游',
    likeCount: 267,
    commentCount: 32,
    repostCount: 9,
    liked: false,
    status: 'PUBLISHED',
    createdAt: '2026-05-13 17:32:00'
  },
  {
    id: 7,
    userId: 5,
    nickname: '林小满',
    avatar: '',
    level: 'Lv.6',
    content:
      '新发现：南山路的美术馆在周四下午人最少，出来沿着湖走到柳浪闻莺，正好赶上日落。',
    images: [IMG.nanshan],
    routeId: 7,
    routeTitle: '南山路 · 林荫与美术馆',
    topic: '城市褶皱',
    likeCount: 87,
    commentCount: 11,
    repostCount: 3,
    liked: false,
    status: 'PUBLISHED',
    createdAt: '2026-05-12 15:06:00'
  },
  {
    id: 8,
    userId: 8,
    nickname: '沈知遥',
    avatar: '',
    level: 'Lv.7',
    content:
      '推荐一家苏州河边的咖啡店，窗边可以看到四行仓库。点了一杯桂花拿铁，坐了一个下午，看货船从眼前慢慢开过。',
    images: [IMG.creek],
    routeId: 3,
    routeTitle: '苏州河 · 桥影工业记',
    topic: '巷口咖啡',
    likeCount: 233,
    commentCount: 27,
    repostCount: 11,
    liked: false,
    status: 'PUBLISHED',
    createdAt: '2026-05-11 14:20:00'
  }
]

export const comments = {
  1: [
    { id: 1, postId: 1, userId: 9, nickname: '一颗青梅', avatar: '', content: '这面墙我也遇到过，下午的光真的绝了。', createdAt: '2026-05-18 19:01:00' },
    { id: 2, postId: 1, userId: 7, nickname: '阿盐', avatar: '', content: '已加入周末散步清单。', createdAt: '2026-05-18 19:20:00' }
  ],
  2: [
    { id: 3, postId: 2, userId: 10, nickname: '岛屿来信', avatar: '', content: '晨雾里的西湖才是本体，照片太有氛围了。', createdAt: '2026-05-17 10:03:00' }
  ]
}

export const teams = [
  {
    id: 1,
    title: '周末武康路｜拍照搭子',
    routeId: 2,
    routeTitle: '武康路 · 梧桐深处',
    routeCover: IMG.wukang,
    city: '上海',
    status: 'RECRUITING',
    statusText: '招募中',
    startTime: '2026-05-23 14:30:00',
    maxMembers: 6,
    currentMembers: 4,
    leaderId: 11,
    leaderName: '林小满',
    leaderAvatar: '',
    leaderCredit: 103,
    meetingPoint: '武康大楼正门',
    meetingLat: 31.2047,
    meetingLng: 121.4386,
    description: '不赶路，主要拍建筑和街角。欢迎带相机，也欢迎只来散步的朋友。结束后可以一起喝咖啡。',
    contractFrozen: 10,
    members: [
      { id: 11, userId: 11, nickname: '林小满', avatar: '', role: 'LEADER', credit: 103, joinedAt: '2026-05-15 10:00:00' },
      { id: 12, userId: 12, nickname: '一颗青梅', avatar: '', role: 'MEMBER', credit: 100, joinedAt: '2026-05-16 11:20:00' },
      { id: 13, userId: 13, nickname: '阿盐', avatar: '', role: 'MEMBER', credit: 98, joinedAt: '2026-05-16 16:45:00' },
      { id: 14, userId: 14, nickname: 'Momo', avatar: '', role: 'MEMBER', credit: 100, joinedAt: '2026-05-17 09:10:00' }
    ],
    applications: [
      { id: 101, memberId: 101, userId: 15, nickname: '岛屿来信', avatar: '', message: '喜欢拍胶片，可以帮忙拍合照。', credit: 97, createdAt: '2026-05-18 20:12:00' }
    ],
    reviews: [],
    myMemberRole: ''
  },
  {
    id: 2,
    title: '苏州河慢跑 + 工业建筑观察',
    routeId: 3,
    routeTitle: '苏州河 · 桥影工业记',
    routeCover: IMG.creek,
    city: '上海',
    status: 'ONGOING',
    statusText: '进行中',
    startTime: '2026-05-19 07:30:00',
    maxMembers: 8,
    currentMembers: 5,
    leaderId: 16,
    leaderName: '沈知遥',
    leaderAvatar: '',
    leaderCredit: 105,
    meetingPoint: '四行仓库纪念广场',
    meetingLat: 31.2442,
    meetingLng: 121.4666,
    description: '轻量慢跑 3.6km，途中会在四行仓库和 M50 停留。配速 7 分左右，不拉爆。',
    contractFrozen: 10,
    members: [
      { id: 21, userId: 16, nickname: '沈知遥', avatar: '', role: 'LEADER', credit: 105, joinedAt: '2026-05-10 09:00:00' },
      { id: 22, userId: 17, nickname: '周末出走', avatar: '', role: 'MEMBER', credit: 100, joinedAt: '2026-05-11 12:00:00' },
      { id: 23, userId: 18, nickname: '莫奈的花园', avatar: '', role: 'MEMBER', credit: 96, joinedAt: '2026-05-12 14:00:00' },
      { id: 24, userId: 19, nickname: '一只海鸥', avatar: '', role: 'MEMBER', credit: 100, joinedAt: '2026-05-13 09:30:00' },
      { id: 25, userId: 20, nickname: '小南', avatar: '', role: 'MEMBER', credit: 99, joinedAt: '2026-05-14 17:00:00' }
    ],
    applications: [],
    reviews: [],
    myMemberRole: ''
  },
  {
    id: 3,
    title: '西溪看芦苇｜慢慢走版',
    routeId: 8,
    routeTitle: '西溪湿地 · 芦苇慢行',
    routeCover: IMG.wetland,
    city: '杭州',
    status: 'FINISHED',
    statusText: '已结束',
    startTime: '2026-05-10 15:00:00',
    maxMembers: 6,
    currentMembers: 4,
    leaderId: 9,
    leaderName: '岛屿来信',
    leaderAvatar: '',
    leaderCredit: 100,
    meetingPoint: '西溪湿地周家村入口',
    meetingLat: 30.2682,
    meetingLng: 120.0724,
    description: '走完大概两小时，中间预留了观鸟时间。现在回忆起来，那天的风真的很舒服。',
    contractFrozen: 10,
    members: [
      { id: 31, userId: 9, nickname: '岛屿来信', avatar: '', role: 'LEADER', credit: 100, joinedAt: '2026-05-03 09:00:00' },
      { id: 32, userId: 11, nickname: '林小满', avatar: '', role: 'MEMBER', credit: 103, joinedAt: '2026-05-03 10:10:00' },
      { id: 33, userId: 13, nickname: '阿盐', avatar: '', role: 'MEMBER', credit: 98, joinedAt: '2026-05-04 11:30:00' },
      { id: 34, userId: 15, nickname: 'Momo', avatar: '', role: 'MEMBER', credit: 100, joinedAt: '2026-05-05 08:20:00' }
    ],
    applications: [],
    reviews: [
      { id: 1, fromUserId: 11, fromName: '林小满', targetUserId: 9, targetName: '岛屿来信', rating: 5, content: '路线节奏很好，队长也很细心，下次还来。', createdAt: '2026-05-10 18:20:00' }
    ],
    myMemberRole: ''
  },
  {
    id: 4,
    title: '龙井茶山·清晨徒步',
    routeId: 4,
    routeTitle: '龙井茶山 · 九溪问茶',
    routeCover: IMG.longjing,
    city: '杭州',
    status: 'RECRUITING',
    statusText: '招募中',
    startTime: '2026-05-25 08:00:00',
    maxMembers: 5,
    currentMembers: 2,
    leaderId: 12,
    leaderName: '周末出走',
    leaderAvatar: '',
    leaderCredit: 101,
    meetingPoint: '龙井村公交站',
    meetingLat: 30.2216,
    meetingLng: 120.1052,
    description: '雨后走九溪，想找几个喜欢山野的朋友。需要防滑鞋，全程约 2.5 小时，中途会停下来喝茶。',
    contractFrozen: 10,
    members: [
      { id: 41, userId: 12, nickname: '周末出走', avatar: '', role: 'LEADER', credit: 101, joinedAt: '2026-05-18 09:00:00' },
      { id: 42, userId: 14, nickname: '一只海鸥', avatar: '', role: 'MEMBER', credit: 100, joinedAt: '2026-05-19 10:00:00' }
    ],
    applications: [],
    reviews: [],
    myMemberRole: ''
  }
]

export const coupons = [
  {
    id: 1,
    merchantId: 1,
    merchantName: '禾野咖啡',
    title: '手冲咖啡第二杯半价',
    description: '西湖边的安静小店，凭券享手冲第二杯半价。',
    discount: '第二杯半价',
    threshold: '无门槛',
    expireAt: '2026-06-30',
    status: 'UNUSED',
    claimed: true,
    code: 'CW-HY-0421',
    spotId: 102,
    distance: 180,
    coverUrl: IMG.wukang,
    color: '#6B5A44'
  },
  {
    id: 2,
    merchantName: '弄堂小馆',
    title: '葱油拌面套餐立减 8 元',
    description: '田子坊支弄里的街坊面馆，午市可用。',
    discount: '立减 8 元',
    threshold: '满 28 元可用',
    expireAt: '2026-06-15',
    status: 'UNUSED',
    claimed: true,
    code: 'CW-NT-1108',
    spotId: 504,
    distance: 320,
    coverUrl: IMG.tianzifang,
    color: '#A66342'
  },
  {
    id: 3,
    merchantName: '九溪茶室',
    title: '龙井茶 + 桂花糕 9 折',
    description: '走完九溪，用一杯茶收尾。',
    discount: '9 折',
    threshold: '堂食可用',
    expireAt: '2026-05-31',
    status: 'USED',
    claimed: true,
    code: 'CW-JX-0072',
    spotId: 405,
    distance: 520,
    coverUrl: IMG.longjing,
    color: '#4E6B4E'
  },
  {
    id: 4,
    merchantName: '梧桐面包房',
    title: '任意面包买二赠一',
    description: '武康庭小院里的面包房，每日现烤。',
    discount: '买二赠一',
    threshold: '赠送同款面包',
    expireAt: '2026-07-10',
    status: 'UNUSED',
    claimed: false,
    code: '',
    spotId: 202,
    distance: 260,
    coverUrl: IMG.wukang,
    color: '#8D6B4F'
  },
  {
    id: 5,
    merchantName: '河岸书店',
    title: '城市主题图书 85 折',
    description: '苏州河边的独立书店，选一本城市读物。',
    discount: '85 折',
    threshold: '满 50 元可用',
    expireAt: '2026-06-20',
    status: 'UNUSED',
    claimed: false,
    code: '',
    spotId: 304,
    distance: 410,
    coverUrl: IMG.creek,
    color: '#435B4A'
  }
]

export const membershipPlans = [
  {
    id: 1,
    name: '漫游月卡',
    subtitle: '给这个月多留几次出门',
    price: 19.9,
    originalPrice: 29.9,
    duration: '30 天',
    recommended: false,
    benefits: ['不限次发起组队', '路线收藏置顶', '每月 2 张商家券']
  },
  {
    id: 2,
    name: '巷游年卡',
    subtitle: '把一整年的城市散步提前预订',
    price: 169,
    originalPrice: 239,
    duration: '365 天',
    recommended: true,
    benefits: ['不限次发起组队', '专属路线推荐标签', '每月 5 张商家券', '会员专属线下活动']
  },
  {
    id: 3,
    name: '双人季卡',
    subtitle: '和一个人，走过一个季节',
    price: 59,
    originalPrice: 89,
    duration: '90 天',
    recommended: false,
    benefits: ['两人共享会员权益', '不限次发起组队', '每月 4 张商家券', '路线海报去水印']
  }
]

export const notifications = [
  { id: 1, type: 'TEAM', title: '你有一条入队申请', content: '岛屿来信申请加入「周末武康路｜拍照搭子」', read: false, createdAt: '2026-05-19 10:20:00' },
  { id: 2, type: 'SYSTEM', title: '本周城市漫步灵感已送达', content: '为你挑了 3 条 3 公里内的新路线，去看看吧。', read: false, createdAt: '2026-05-18 09:00:00' },
  { id: 3, type: 'COUPON', title: '新券到账', content: '禾野咖啡「第二杯半价」已放入你的券包。', read: true, createdAt: '2026-05-17 14:30:00' },
  { id: 4, type: 'CREDIT', title: '信用分更新', content: '完成一次组队行程，信用分 +1，当前 101。', read: true, createdAt: '2026-05-10 19:00:00' }
]

export const currentUser = {
  id: 11,
  nickname: '林小满',
  avatar: '',
  city: '杭州',
  bio: '在城市褶皱里收集光。散步、拍照，偶尔写一点路边的故事。',
  role: 'USER',
  level: 'Lv.6',
  creditScore: 103,
  frozenScore: 10,
  creditLevel: '优秀',
  phone: '138****6721',
  realNameStatus: 'VERIFIED',
  realName: '林*',
  membership: { active: true, name: '漫游月卡', expireAt: '2026-06-18' },
  badges: ['路线收藏家', '城市记录者', '靠谱队长'],
  interestTags: ['建筑人文', '城市摄影', '咖啡小店', '湖畔水岸'],
  joinedAt: '2025-09-12',
  stats: { footprints: 28, routes: 12, posts: 16, likes: 842, teams: 7, following: 128, followers: 362 }
}

export const creditInfo = {
  score: 103,
  level: '优秀',
  frozen: 10,
  permissions: { canCreateTeam: true, canJoinTeam: true, priorityRecommend: true },
  logs: [
    { id: 1, type: 'ADD', delta: 1, reason: '完成「西溪看芦苇」组队行程', createdAt: '2026-05-10 19:00:00' },
    { id: 2, type: 'ADD', delta: 2, reason: '发布优质社区动态', createdAt: '2026-04-28 12:20:00' },
    { id: 3, type: 'FREEZE', delta: -10, reason: '发起组队契约金冻结', createdAt: '2026-05-15 10:00:00' },
    { id: 4, type: 'ADD', delta: 3, reason: '实名认证奖励', createdAt: '2025-09-12 09:00:00' }
  ]
}

export const footprintRouteSets = [
  { routeId: 1, routeTitle: '西湖十景 · 晨雾漫行', coverUrl: IMG.westlake, date: '2026-05-03', spots: 5, km: 4.2, color: '#1F4E3D' },
  { routeId: 2, routeTitle: '武康路 · 梧桐深处', coverUrl: IMG.wukang, date: '2026-05-10', spots: 5, km: 2.8, color: '#E66A3C' },
  { routeId: 4, routeTitle: '龙井茶山 · 九溪问茶', coverUrl: IMG.longjing, date: '2026-05-17', spots: 4, km: 5.0, color: '#5F8874' },
  { routeId: 8, routeTitle: '西溪湿地 · 芦苇慢行', coverUrl: IMG.wetland, date: '2026-05-24', spots: 5, km: 4.8, color: '#C9A75D' }
]

export const footprintMap = {
  points: [
    { routeId: 1, routeTitle: '西湖十景 · 晨雾漫行', name: '断桥残雪', lat: 30.2591, lng: 120.1487, date: '2026-05-03', color: '#1F4E3D' },
    { routeId: 1, routeTitle: '西湖十景 · 晨雾漫行', name: '北山街梧桐道', lat: 30.2615, lng: 120.1471, date: '2026-05-03', color: '#1F4E3D' },
    { routeId: 1, routeTitle: '西湖十景 · 晨雾漫行', name: '保俶塔', lat: 30.2649, lng: 120.1438, date: '2026-05-03', color: '#1F4E3D' },
    { routeId: 1, routeTitle: '西湖十景 · 晨雾漫行', name: '孤山公园', lat: 30.2535, lng: 120.1456, date: '2026-05-03', color: '#1F4E3D' },
    { routeId: 2, routeTitle: '武康路 · 梧桐深处', name: '武康大楼', lat: 31.2047, lng: 121.4386, date: '2026-05-10', color: '#E66A3C' },
    { routeId: 2, routeTitle: '武康路 · 梧桐深处', name: '武康庭', lat: 31.2083, lng: 121.4421, date: '2026-05-10', color: '#E66A3C' },
    { routeId: 2, routeTitle: '武康路 · 梧桐深处', name: '巴金故居', lat: 31.2071, lng: 121.4434, date: '2026-05-10', color: '#E66A3C' },
    { routeId: 4, routeTitle: '龙井茶山 · 九溪问茶', name: '龙井村', lat: 30.2216, lng: 120.1052, date: '2026-05-17', color: '#5F8874' },
    { routeId: 4, routeTitle: '龙井茶山 · 九溪问茶', name: '九溪烟树', lat: 30.2054, lng: 120.1128, date: '2026-05-17', color: '#5F8874' },
    { routeId: 4, routeTitle: '龙井茶山 · 九溪问茶', name: '九溪十八涧', lat: 30.2006, lng: 120.1164, date: '2026-05-17', color: '#5F8874' },
    { routeId: 8, routeTitle: '西溪湿地 · 芦苇慢行', name: '周家村入口', lat: 30.2682, lng: 120.0724, date: '2026-05-24', color: '#C9A75D' },
    { routeId: 8, routeTitle: '西溪湿地 · 芦苇慢行', name: '芦苇荡栈道', lat: 30.2711, lng: 120.0763, date: '2026-05-24', color: '#C9A75D' },
    { routeId: 8, routeTitle: '西溪湿地 · 芦苇慢行', name: '落日草坡', lat: 30.2604, lng: 120.0791, date: '2026-05-24', color: '#C9A75D' }
  ],
  stats: { totalSpots: 28, totalKm: 16.8, totalRoutes: 4, totalDays: 18 },
  lines: footprintRouteSets.map((r) => ({ routeId: r.routeId, routeTitle: r.routeTitle }))
}

const adminPosts = [
  { id: 31, userId: 21, nickname: '晚风', avatar: '', content: '分享一条私藏的滨江散步路线，傍晚的风非常舒服。', images: [IMG.bund], topic: '落日收藏家', status: 'PENDING', likeCount: 12, commentCount: 3, createdAt: '2026-05-19 20:11:00' },
  { id: 32, userId: 22, nickname: '西西', avatar: '', content: '武康路附近新开的咖啡店，拿铁不错，就是周末人有点多。', images: [IMG.wukang], topic: '巷口咖啡', status: 'PENDING', likeCount: 8, commentCount: 1, createdAt: '2026-05-19 18:03:00' },
  { id: 33, userId: 23, nickname: '阿布', avatar: '', content: '转卖两个城市漫步名额，价格好商量，私信。', images: [], topic: '', status: 'REJECTED', likeCount: 0, commentCount: 0, createdAt: '2026-05-19 15:22:00' },
  { id: 34, userId: 24, nickname: '林间', avatar: '', content: '西溪的芦苇已经绿了，分享几张今天拍的照片。', images: [IMG.wetland], topic: '春日漫游', status: 'PUBLISHED', likeCount: 34, commentCount: 5, createdAt: '2026-05-19 11:10:00' },
  { id: 35, userId: 25, nickname: '路过的猫', avatar: '', content: '低价出售三张会员券，非诚勿扰。', images: [], topic: '', status: 'OFFLINE', likeCount: 2, commentCount: 0, createdAt: '2026-05-18 22:09:00' }
]

export const adminData = {
  summary: [
    { key: 'dau', label: '今日活跃用户', value: '2,864', delta: '+12.6%', tone: 'green', icon: 'users' },
    { key: 'routes', label: '路线累计浏览', value: '68,921', delta: '+8.4%', tone: 'orange', icon: 'route' },
    { key: 'successRate', label: '组队成团率', value: '78.4%', delta: '+3.1%', tone: 'gold', icon: 'team' },
    { key: 'redeemRate', label: '优惠券核销率', value: '61.8%', delta: '+1.7%', tone: 'blue', icon: 'ticket' },
    { key: 'checkins', label: '今日打卡数', value: '926', delta: '+18.2%', tone: 'green', icon: 'pin' },
    { key: 'conversion', label: '推荐转化率', value: '24.7%', delta: '+2.8%', tone: 'orange', icon: 'spark' }
  ],
  trend7: [
    { date: '05-13', dau: 1980, checkins: 610, teams: 36 },
    { date: '05-14', dau: 2260, checkins: 680, teams: 42 },
    { date: '05-15', dau: 2150, checkins: 640, teams: 38 },
    { date: '05-16', dau: 2480, checkins: 760, teams: 48 },
    { date: '05-17', dau: 2840, checkins: 890, teams: 54 },
    { date: '05-18', dau: 2650, checkins: 840, teams: 50 },
    { date: '05-19', dau: 2864, checkins: 926, teams: 57 }
  ],
  trend30: Array.from({ length: 30 }, (_, i) => {
    const d = new Date(2026, 3, 20 + i)
    const wave = Math.round(Math.sin(i * 0.7) * 160 + i * 22)
    return {
      date: `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
      dau: 1880 + wave,
      checkins: 520 + Math.round(wave * 0.28),
      teams: 28 + Math.round(i * 0.8 + Math.sin(i) * 5)
    }
  }),
  heatmap: routes.flatMap((r) => r.spots.map((s, idx) => ({ name: s.name, route: r.title, lat: s.lat, lng: s.lng, value: 20 + ((r.id * 17 + idx * 11) % 90) }))),
  funnel: [
    { stage: '路线曝光', value: 100, count: 68921 },
    { stage: '进入详情', value: 62, count: 42731 },
    { stage: '收藏路线', value: 31, count: 21367 },
    { stage: '发起组队', value: 14, count: 9650 },
    { stage: '完成打卡', value: 8.6, count: 5927 }
  ],
  recommend: [
    { name: 'UserCF 协同过滤', click: 12840, conversion: 31.2, color: '#1F4E3D' },
    { name: '兴趣标签匹配', click: 9860, conversion: 27.8, color: '#5F8874' },
    { name: 'LBS 距离衰减', click: 7610, conversion: 22.4, color: '#C9A75D' },
    { name: '热度加权', click: 11220, conversion: 19.6, color: '#E66A3C' }
  ],
  users: [
    { id: 1, nickname: '林小满', phone: '138****6721', role: 'USER', status: 'ACTIVE', credit: 103, level: 'Lv.6', city: '杭州', joinedAt: '2025-09-12', posts: 16, teams: 7 },
    { id: 2, nickname: '沈知遥', phone: '139****2214', role: 'LEADER', status: 'ACTIVE', credit: 105, level: 'Lv.7', city: '上海', joinedAt: '2025-08-03', posts: 23, teams: 14 },
    { id: 3, nickname: '阿盐', phone: '137****3091', role: 'USER', status: 'ACTIVE', credit: 98, level: 'Lv.5', city: '杭州', joinedAt: '2025-10-17', posts: 8, teams: 4 },
    { id: 4, nickname: '一颗青梅', phone: '136****7742', role: 'USER', status: 'ACTIVE', credit: 100, level: 'Lv.3', city: '上海', joinedAt: '2025-11-02', posts: 5, teams: 2 },
    { id: 5, nickname: '晚风', phone: '135****6800', role: 'USER', status: 'MUTED', credit: 72, level: 'Lv.2', city: '上海', joinedAt: '2026-01-12', posts: 1, teams: 0 },
    { id: 6, nickname: 'Momo', phone: '133****5198', role: 'USER', status: 'BANNED', credit: 58, level: 'Lv.1', city: '杭州', joinedAt: '2026-02-25', posts: 0, teams: 1 }
  ],
  adminRoutes: routes.map((r) => ({ ...r, status: r.id === 9 ? 'OFFLINE' : 'PUBLISHED', updatedAt: '2026-05-18 10:00:00' })),
  adminPosts,
  reports: [
    { id: 1, targetType: 'POST', targetId: 33, targetName: '「转卖城市漫步名额」', reporter: '林小满', reason: '广告营销', detail: '疑似倒卖活动名额，请核实。', status: 'PENDING', createdAt: '2026-05-19 15:30:00' },
    { id: 2, targetType: 'USER', targetId: 5, targetName: '晚风', reporter: '阿盐', reason: '言语骚扰', detail: '在队伍群聊中多次发送不当言论。', status: 'PENDING', createdAt: '2026-05-19 12:08:00' },
    { id: 3, targetType: 'TEAM', targetId: 4, targetName: '龙井茶山·清晨徒步', reporter: '一颗青梅', reason: '虚假信息', detail: '集合地点与路线信息不一致。', status: 'HANDLED', createdAt: '2026-05-18 17:42:00' }
  ],
  adminTeams: teams.map((t) => ({
    id: t.id,
    title: t.title,
    routeTitle: t.routeTitle,
    leaderName: t.leaderName,
    city: t.city,
    status: t.status,
    startTime: t.startTime,
    currentMembers: t.currentMembers,
    maxMembers: t.maxMembers,
    contractFrozen: t.contractFrozen,
    reports: t.id === 4 ? 2 : 0,
    risk: t.id === 4 ? 'HIGH' : 'NORMAL'
  })),
  merchants: [
    { id: 1, name: '禾野咖啡', category: '咖啡茶饮', address: '杭州市西湖区北山街 27 号', contact: '周女士', phone: '138****0021', lat: 30.2615, lng: 120.1471, status: 'ACTIVE', coupons: 2, redemptions: 386 },
    { id: 2, name: '弄堂小馆', category: '餐饮', address: '上海市黄浦区泰康路 210 弄', contact: '陈先生', phone: '139****0098', lat: 31.2079, lng: 121.4701, status: 'ACTIVE', coupons: 1, redemptions: 214 },
    { id: 3, name: '九溪茶室', category: '茶空间', address: '杭州市西湖区九溪路 8 号', contact: '吴女士', phone: '137****0122', lat: 30.1987, lng: 120.1191, status: 'ACTIVE', coupons: 1, redemptions: 158 },
    { id: 4, name: '梧桐面包房', category: '烘焙', address: '上海市徐汇区武康路 376 号', contact: '林先生', phone: '136****0344', lat: 31.2083, lng: 121.4421, status: 'PAUSED', coupons: 1, redemptions: 92 }
  ],
  couponTemplates: [
    { id: 1, merchantId: 1, merchantName: '禾野咖啡', title: '手冲咖啡第二杯半价', type: 'DISCOUNT', discount: '第二杯半价', threshold: 0, total: 1000, claimed: 620, used: 386, status: 'ACTIVE', expireAt: '2026-06-30' },
    { id: 2, merchantId: 2, merchantName: '弄堂小馆', title: '葱油拌面套餐立减 8 元', type: 'CASH', discount: '8 元', threshold: 28, total: 500, claimed: 280, used: 214, status: 'ACTIVE', expireAt: '2026-06-15' },
    { id: 3, merchantId: 3, merchantName: '九溪茶室', title: '龙井茶 + 桂花糕 9 折', type: 'DISCOUNT', discount: '9 折', threshold: 0, total: 300, claimed: 158, used: 158, status: 'ENDED', expireAt: '2026-05-31' }
  ],
  settlements: [
    { id: 'ST202605001', merchantId: 1, merchantName: '禾野咖啡', period: '2026-04-01 ~ 2026-04-30', orderCount: 286, gross: 12860, commission: 1286, payable: 11574, status: 'SETTLED', createdAt: '2026-05-02 09:00:00' },
    { id: 'ST202605002', merchantId: 2, merchantName: '弄堂小馆', period: '2026-04-01 ~ 2026-04-30', orderCount: 174, gross: 9420, commission: 942, payable: 8478, status: 'PENDING', createdAt: '2026-05-02 09:10:00' },
    { id: 'ST202605003', merchantId: 3, merchantName: '九溪茶室', period: '2026-04-01 ~ 2026-04-30', orderCount: 98, gross: 4880, commission: 488, payable: 4392, status: 'PENDING', createdAt: '2026-05-02 09:20:00' }
  ],
  configs: { cfWeight: 0.35, interestWeight: 0.3, distanceWeight: 0.2, hotWeight: 0.15, candidateLimit: 80, coldStartThreshold: 5 },
  auditLogs: [
    { id: 1, operator: 'admin', role: 'ADMIN', action: '审核通过动态 #34', module: '内容审核', ip: '127.0.0.1', createdAt: '2026-05-19 20:31:00' },
    { id: 2, operator: 'operator01', role: 'OPERATOR', action: '更新算法权重（CF 0.35 → 0.40）', module: '算法配置', ip: '127.0.0.1', createdAt: '2026-05-19 18:20:00' },
    { id: 3, operator: 'auditor01', role: 'AUDITOR', action: '驳回动态 #33', module: '内容审核', ip: '127.0.0.1', createdAt: '2026-05-19 16:02:00' },
    { id: 4, operator: 'admin', role: 'ADMIN', action: '强制解散队伍 #4', module: '组队监控', ip: '127.0.0.1', createdAt: '2026-05-19 15:12:00' },
    { id: 5, operator: 'operator01', role: 'OPERATOR', action: '生成商家结算单 ST202605003', module: '结算对账', ip: '127.0.0.1', createdAt: '2026-05-19 10:08:00' }
  ]
}

export const adminAccounts = [
  { username: 'admin', password: 'admin123', name: '超级管理员', role: 'ADMIN' },
  { username: 'operator', password: 'operator123', name: '运营专员', role: 'OPERATOR' },
  { username: 'auditor', password: 'auditor123', name: '内容审核员', role: 'AUDITOR' }
]

export function clone(data) {
  return JSON.parse(JSON.stringify(data))
}
