INSERT INTO app_user (id, openid, unionid, username, password, nickname, avatar, phone, real_name, id_card_masked, verified, role, credit_score, credit_frozen, vip_level, vip_expire_at, city, bio, status, last_login_at) VALUES
(1, 'admin-openid', NULL, 'admin', '{noop}admin123', '平台管理员', '/assets/avatar-admin.png', '13800000000', '系统管理员', '3301**********0011', TRUE, 'ADMIN', 100, 0, 1, '2027-12-31 23:59:59', '杭州', '巷游平台运营中心', 'ACTIVE', CURRENT_TIMESTAMP),
(2, 'demo-user', NULL, NULL, NULL, '林小满', '/assets/avatar-1.png', '13900000001', '林小满', '3301**********2233', TRUE, 'USER', 96, 0, 0, NULL, '杭州', '在城市褶皱里寻找好故事。', 'ACTIVE', CURRENT_TIMESTAMP),
(3, 'demo-leader', NULL, NULL, NULL, '周屿', '/assets/avatar-2.png', '13900000002', '周屿', '3301**********4455', TRUE, 'LEADER', 100, 0, 1, '2027-06-30 23:59:59', '杭州', '认证领队 · 建筑与街巷爱好者', 'ACTIVE', CURRENT_TIMESTAMP),
(4, 'demo-ali', NULL, NULL, NULL, '阿梨', '/assets/avatar-3.png', '13900000003', '沈梨', '3101**********6677', TRUE, 'USER', 88, 0, 0, NULL, '上海', '咖啡、旧建筑、胶片。', 'ACTIVE', CURRENT_TIMESTAMP),
(5, 'demo-chen', NULL, NULL, NULL, '陈默', '/assets/avatar-4.png', '13900000004', '陈默', '3301**********8899', TRUE, 'USER', 74, 0, 0, NULL, '杭州', '周末出门走走。', 'ACTIVE', CURRENT_TIMESTAMP),
(6, 'demo-shan', NULL, NULL, NULL, '山风', '/assets/avatar-5.png', '13900000005', '顾山', '3201**********1122', TRUE, 'USER', 100, 0, 0, NULL, '苏州', '把城市走成一张地图。', 'ACTIVE', CURRENT_TIMESTAMP),
(7, 'operator-openid', NULL, 'operator', '{noop}operator123', '运营专员', '/assets/avatar-admin.png', '13800000001', '平台运营', '3301**********0022', TRUE, 'OPERATOR', 100, 0, 0, NULL, '杭州', '路线与活动运营', 'ACTIVE', CURRENT_TIMESTAMP),
(8, 'auditor-openid', NULL, 'auditor', '{noop}auditor123', '内容审核员', '/assets/avatar-default.png', '13800000002', '内容审核', '3301**********0033', TRUE, 'AUDITOR', 100, 0, 0, NULL, '杭州', '社区内容安全', 'ACTIVE', CURRENT_TIMESTAMP);

-- 商家端演示账号：username=luckin / password=luckin123（密码为明文演示模式）
INSERT INTO app_user (id, openid, username, password, nickname, avatar, phone, verified, role, credit_score, credit_frozen, vip_level, city, bio, status, merchant_id) VALUES
(9, 'merchant-luckin', 'luckin', '{noop}luckin123', '瑞幸咖啡商家端', '/assets/avatar-default.png', '0571-88880004', TRUE, 'MERCHANT', 100, 0, 0, '杭州', '瑞幸咖啡（断桥店）商家账号', 'ACTIVE', 4);

INSERT INTO user_interest (user_id, tag) VALUES
(2, '历史建筑'), (2, '探店美食'), (2, '摄影'), (2, '市井烟火'),
(3, '历史建筑'), (3, '建筑美学'), (3, '摄影'),
(4, '咖啡'), (4, '历史建筑'), (4, '艺术'),
(5, '自然徒步'), (5, '茶文化'),
(6, '摄影'), (6, '艺术'), (6, '市井烟火');

INSERT INTO cw_route (id, title, subtitle, cover_url, city, description, duration_min, distance_km, difficulty, calories, tags, status, official, creator_id, view_count, favorite_count, checkin_count, hot_score) VALUES
(1, '西湖以西·北山街民国漫游', '一条北山街，半部民国史', '/assets/route-1.jpg', '杭州', '从断桥出发，沿北山街向西。梧桐、湖光与旧居交错，把西湖最安静的一面走给你看。沿途可在楼外楼歇脚，傍晚到曲院风荷等一场落日。', 120, 4.80, '轻松', 310, '历史建筑,湖景,摄影,citywalk', 'PUBLISHED', TRUE, 1, 1850, 326, 412, 95.2),
(2, '河坊街·南宋市井寻味', '穿过御街，吃一口老杭州', '/assets/route-2.jpg', '杭州', '从吴山广场入巷，经河坊街、胡庆余堂到鼓楼。看老字号、听市声，沿途安排三次小份探店，适合第一次来杭州的朋友。', 90, 3.20, '轻松', 210, '探店美食,历史建筑,市井烟火', 'PUBLISHED', TRUE, 1, 1420, 248, 388, 88.6),
(3, '运河边·拱宸桥工业遗存', '从码头到桥西，读一条河的百年', '/assets/route-3.jpg', '杭州', '京杭大运河杭州段最精华的一段。仓库、码头、拱宸桥与桥西直街串成线，傍晚灯亮后尤其好看。', 150, 5.10, '中等', 360, '工业风,历史建筑,摄影,夜景', 'PUBLISHED', TRUE, 1, 980, 176, 205, 72.3),
(4, '龙井村·茶山慢行', '把周末交给茶园和溪水', '/assets/route-4.jpg', '杭州', '从龙井村沿茶山进入九溪十八涧，经理安寺、杨梅岭到满觉陇。上坡较多，建议穿徒步鞋，沿途有茶农小摊可补水。', 180, 6.50, '挑战', 520, '自然徒步,茶文化,摄影', 'PUBLISHED', TRUE, 1, 760, 142, 168, 64.8),
(5, '武康路·梧桐区建筑漫步', '一栋楼，一条街，一座城', '/assets/route-5.jpg', '上海', '武康大楼开场，沿武康路、五原路慢慢走。法式公寓、名人旧居与街角咖啡店交替出现，是上海最适合CityWalk的街区之一。', 110, 4.20, '轻松', 280, '历史建筑,咖啡,摄影', 'PUBLISHED', TRUE, 1, 2200, 412, 516, 99.1),
(6, '苏州河·外滩源城市切片', '从仓库到天际线', '/assets/route-6.jpg', '上海', '沿苏州河北岸向东，经四行仓库、总商会旧址到外白渡桥。城市更新、工业记忆与陆家嘴天际线在同一条步行线上相遇。', 150, 5.80, '中等', 390, '建筑美学,夜景,历史建筑', 'PUBLISHED', TRUE, 1, 1180, 201, 247, 78.4),
(7, '愚园路·弄堂烟火', '梧桐深处有人家', '/assets/route-7.jpg', '上海', '从静安寺转入愚园路，弄堂、学校、旧式洋房与社区小店并存。路线短、补给多，适合带朋友边聊边走。', 100, 3.60, '轻松', 230, '市井烟火,探店美食,咖啡', 'PUBLISHED', TRUE, 1, 890, 155, 198, 69.5),
(8, '良渚·玉鸟集艺术漫游', '在五千年的土地上吹晚风', '/assets/route-8.jpg', '杭州', '从良渚文化艺术中心出发，经玉鸟集、良渚博物院到美丽洲教堂。建筑、展览与草地野餐组合成一条松弛的周末路线。', 130, 5.50, '轻松', 300, '艺术,建筑美学,亲子友好', 'PUBLISHED', TRUE, 1, 620, 118, 132, 57.2);

INSERT INTO route_spot (id, route_id, seq_no, name, address, lat, lng, description, image_url) VALUES
(1, 1, 1, '断桥残雪', '杭州市西湖区北山街', 30.25920, 120.14830, '白堤东端的起点，清晨人少，湖面有雾时最好看。', '/assets/spot-1.jpg'),
(2, 1, 2, '白堤', '杭州市西湖区白堤', 30.25810, 120.14420, '一条适合慢慢走的湖堤，两侧都是水。', '/assets/spot-2.jpg'),
(3, 1, 3, '楼外楼', '杭州市西湖区孤山路30号', 30.25310, 120.14020, '百年老字号，推荐靠窗的位置。', '/assets/spot-3.jpg'),
(4, 1, 4, '西泠桥', '杭州市西湖区北山街', 30.24920, 120.13260, '桥畔有苏小小墓，黄昏光线柔和。', '/assets/spot-4.jpg'),
(5, 1, 5, '曲院风荷', '杭州市西湖区北山街89号', 30.24530, 120.12910, '夏日荷花、秋日残荷，都是西湖的另一面。', '/assets/spot-5.jpg'),
(6, 2, 1, '吴山广场', '杭州市上城区延安路1号', 30.24100, 120.16400, '从这里进山，城隍阁在山顶。', '/assets/spot-6.jpg'),
(7, 2, 2, '河坊街', '杭州市上城区河坊街', 30.23900, 120.16900, '老字号和手艺人聚集的步行街，晚上更热闹。', '/assets/spot-7.jpg'),
(8, 2, 3, '胡庆余堂', '杭州市上城区大井巷95号', 30.23700, 120.16800, '晚清建筑与中药文化，值得进去看看。', '/assets/spot-8.jpg'),
(9, 2, 4, '南宋御街', '杭州市上城区中山中路', 30.24000, 120.17200, '一条从南宋延伸至今的城市主轴。', '/assets/spot-9.jpg'),
(10, 2, 5, '鼓楼', '杭州市上城区中山中路', 30.24200, 120.17400, '老城的高点，适合作为路线收尾。', '/assets/spot-10.jpg'),
(11, 3, 1, '武林门码头', '杭州市拱墅区环城北路', 30.27600, 120.15600, '运河夜游的起点，傍晚有水上巴士。', '/assets/spot-11.jpg'),
(12, 3, 2, '富义仓', '杭州市拱墅区霞湾巷8号', 30.29100, 120.15100, '清代粮仓改造的文化空间。', '/assets/spot-12.jpg'),
(13, 3, 3, '拱宸桥', '杭州市拱墅区桥弄街', 30.32000, 120.14100, '运河上的石拱桥，桥上看船来船往。', '/assets/spot-13.jpg'),
(14, 3, 4, '桥西直街', '杭州市拱墅区桥西直街', 30.32200, 120.13900, '白墙黑瓦的历史街区，有很多小店。', '/assets/spot-14.jpg'),
(15, 3, 5, '小河直街', '杭州市拱墅区小河直街', 30.30700, 120.13900, '临水的老街，适合坐下来喝一杯。', '/assets/spot-15.jpg'),
(16, 4, 1, '龙井村', '杭州市西湖区龙井村', 30.21500, 120.10400, '茶山脚下，空气里有炒茶香。', '/assets/spot-16.jpg'),
(17, 4, 2, '九溪十八涧', '杭州市西湖区九溪路', 30.19600, 120.11300, '溪水穿石而过，夏天格外凉快。', '/assets/spot-17.jpg'),
(18, 4, 3, '理安寺', '杭州市西湖区九溪路', 30.20500, 120.10800, '山中的安静寺院，门前有古树。', '/assets/spot-18.jpg'),
(19, 4, 4, '杨梅岭', '杭州市西湖区杨梅岭', 30.20700, 120.10000, '茶农人家和山间民宿聚集。', '/assets/spot-19.jpg'),
(20, 4, 5, '满觉陇', '杭州市西湖区满觉陇', 30.21500, 120.12000, '秋天桂花满山，适合收尾。', '/assets/spot-20.jpg'),
(21, 5, 1, '武康大楼', '上海市徐汇区淮海中路1850号', 31.20520, 121.43700, '上海最有辨识度的船形公寓。', '/assets/spot-21.jpg'),
(22, 5, 2, '宋庆龄故居', '上海市徐汇区淮海中路1843号', 31.20420, 121.43800, '庭院安静，适合放慢脚步。', '/assets/spot-22.jpg'),
(23, 5, 3, '巴金故居', '上海市徐汇区武康路113号', 31.21000, 121.44300, '文学与梧桐树影交织。', '/assets/spot-23.jpg'),
(24, 5, 4, '罗密欧阳台', '上海市徐汇区武康路210号', 31.21100, 121.44600, '一扇被无数人拍过的阳台。', '/assets/spot-24.jpg'),
(25, 5, 5, '五原路', '上海市徐汇区五原路', 31.21400, 121.44700, '小店、咖啡和菜市场共处一条街。', '/assets/spot-25.jpg'),
(26, 6, 1, '外白渡桥', '上海市黄浦区中山东一路', 31.24500, 121.49000, '苏州河与黄浦江交汇处。', '/assets/spot-26.jpg'),
(27, 6, 2, '圆明园路', '上海市黄浦区圆明园路', 31.24200, 121.48700, '外滩源的历史建筑群。', '/assets/spot-27.jpg'),
(28, 6, 3, '四行仓库', '上海市静安区光复路1号', 31.24300, 121.46500, '一面弹孔墙，一段城市记忆。', '/assets/spot-28.jpg'),
(29, 6, 4, '上海总商会旧址', '上海市静安区北苏州路470号', 31.24500, 121.46900, '苏河湾旁的老建筑。', '/assets/spot-29.jpg'),
(30, 6, 5, '天后宫', '上海市静安区北苏州路', 31.24700, 121.47200, '新旧交错的城市更新现场。', '/assets/spot-30.jpg'),
(31, 7, 1, '静安寺', '上海市静安区南京西路1686号', 31.22400, 121.44500, '金色屋顶与玻璃幕墙同框。', '/assets/spot-31.jpg'),
(32, 7, 2, '愚园公园', '上海市静安区愚园路', 31.22200, 121.43700, '城市中的一小块绿地。', '/assets/spot-32.jpg'),
(33, 7, 3, '涌泉坊', '上海市静安区愚园路395弄', 31.22000, 121.43200, '新式里弄的代表。', '/assets/spot-33.jpg'),
(34, 7, 4, '岐山村', '上海市静安区愚园路1032弄', 31.21800, 121.42800, '弄堂深处的日常烟火。', '/assets/spot-34.jpg'),
(35, 8, 1, '良渚文化艺术中心', '杭州市余杭区玉鸟路', 30.40800, 120.01000, '安藤忠雄设计的清水混凝土建筑。', '/assets/spot-35.jpg'),
(36, 8, 2, '玉鸟集', '杭州市余杭区玉鸟路', 30.40100, 120.01300, '草地、市集和晚风。', '/assets/spot-36.jpg'),
(37, 8, 3, '良渚博物院', '杭州市余杭区美丽洲路1号', 30.39800, 120.02000, '读懂五千年良渚文明。', '/assets/spot-37.jpg'),
(38, 8, 4, '美丽洲教堂', '杭州市余杭区美丽洲路', 30.40500, 120.01800, '木结构小教堂，安静地立在草地上。', '/assets/spot-38.jpg'),
(39, 8, 5, '滨水步道', '杭州市余杭区良渚文化村', 30.41000, 120.00600, '傍晚沿水散步，适合结束一天。', '/assets/spot-39.jpg');

INSERT INTO user_favorite (user_id, route_id) VALUES (2, 1), (2, 5), (2, 8), (3, 1), (3, 4), (4, 5), (4, 6), (5, 2), (6, 8);

INSERT INTO team (id, route_id, leader_id, title, city, meeting_point, meeting_lat, meeting_lng, start_time, max_members, current_members, status, deposit_credit, description) VALUES
(1, 1, 3, '周日北山街，边走边拍', '杭州', '断桥东侧公交站', 30.25920, 120.14830, '2026-12-06 09:00:00', 6, 3, 'RECRUITING', 10, '不赶路，看到好光线就停下来。欢迎带相机，也欢迎空手来。'),
(2, 5, 4, '梧桐区建筑小分队', '上海', '武康大楼正门', 31.20520, 121.43700, '2026-12-05 14:00:00', 5, 4, 'ONGOING', 10, '重点看武康路沿线建筑，全程约 2 小时，结束后一起喝咖啡。'),
(3, 2, 2, '河坊街吃货局', '杭州', '吴山广场地铁站C口', 30.24100, 120.16400, '2026-11-28 17:30:00', 4, 2, 'FINISHED', 10, '每家只点一份，大家一起分着吃。'),
(4, 4, 3, '九溪徒步收秋', '杭州', '龙井村口', 30.21500, 120.10400, '2026-12-12 08:30:00', 5, 1, 'RECRUITING', 10, '全程约 6.5km，有爬升，请穿防滑鞋，自带水。');

INSERT INTO team_member (id, team_id, user_id, role, status, message, deposit_frozen, joined_at, reviewed_at) VALUES
(1, 1, 3, 'LEADER', 'APPROVED', '发起人', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, 1, 4, 'MEMBER', 'APPROVED', '想练习建筑摄影', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(3, 1, 6, 'MEMBER', 'APPROVED', '带一台胶片机', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(4, 1, 2, 'MEMBER', 'PENDING', '第一次参加，想认识新朋友', 0, CURRENT_TIMESTAMP, NULL),
(5, 2, 4, 'LEADER', 'APPROVED', '发起人', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(6, 2, 2, 'MEMBER', 'APPROVED', '喜欢武康路', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(7, 2, 5, 'MEMBER', 'APPROVED', '准时到', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(8, 2, 6, 'MEMBER', 'APPROVED', '我来做记录', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(9, 3, 2, 'LEADER', 'APPROVED', '发起人', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(10, 3, 5, 'MEMBER', 'APPROVED', '负责找店', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(11, 4, 3, 'LEADER', 'APPROVED', '发起人', 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO chat_message (team_id, sender_id, sender_name, type, content, created_at) VALUES
(1, 3, '周屿', 'TEXT', '大家好，周日上午九点断桥见，天气预报是晴天。', '2026-12-01 20:10:00'),
(1, 4, '阿梨', 'TEXT', '收到，我带胶片机，可以帮大家拍照。', '2026-12-01 20:18:00'),
(1, 6, '山风', 'TEXT', '北山街那家咖啡还开着吗？', '2026-12-01 20:25:00'),
(2, 4, '阿梨', 'TEXT', '我已经到武康大楼啦，在正门右边。', '2026-12-05 13:52:00'),
(2, 2, '林小满', 'TEXT', '马上到，等我两分钟！', '2026-12-05 13:56:00');

INSERT INTO checkin (user_id, route_id, spot_id, team_id, lat, lng, distance_m, accuracy, status, created_at) VALUES
(2, 2, 6, 3, 30.24102, 120.16407, 8.2, 12, 'SUCCESS', '2026-11-28 17:34:00'),
(2, 2, 7, 3, 30.23905, 120.16897, 12.5, 10, 'SUCCESS', '2026-11-28 18:02:00'),
(2, 2, 8, 3, 30.23703, 120.16804, 9.7, 14, 'SUCCESS', '2026-11-28 18:25:00'),
(3, 1, 1, 1, 30.25925, 120.14834, 6.4, 8, 'SUCCESS', '2026-11-30 09:05:00'),
(3, 1, 2, 1, 30.25814, 120.14425, 8.1, 9, 'SUCCESS', '2026-11-30 09:26:00'),
(4, 5, 21, 2, 31.20522, 121.43704, 3.2, 6, 'SUCCESS', '2026-12-05 14:03:00'),
(4, 5, 22, 2, 31.20424, 121.43803, 4.8, 7, 'SUCCESS', '2026-12-05 14:20:00'),
(6, 8, 35, NULL, 30.40805, 120.01005, 5.5, 18, 'SUCCESS', '2026-11-22 15:10:00'),
(6, 8, 36, NULL, 30.40105, 120.01306, 7.2, 20, 'SUCCESS', '2026-11-22 15:45:00');

INSERT INTO post (id, user_id, route_id, content, images, topic, status, like_count, comment_count, repost_count, created_at) VALUES
(1, 2, 1, '北山街的梧桐开始黄了。从断桥一路走到曲院风荷，风里都是湖水的味道。推荐下午四点以后来，光线会变得很软。', '/assets/post-1.jpg,/assets/post-2.jpg', '春日漫游', 'PUBLISHED', 36, 4, 2, '2026-11-29 18:20:00'),
(2, 4, 5, '在武康大楼下面等朋友的时候，看到一位老先生在画速写。他说自己在这条街上住了六十年。城市漫游最动人的，大概就是这种偶然。', '/assets/post-3.jpg', '梧桐区漫步', 'PUBLISHED', 58, 7, 5, '2026-11-30 16:08:00'),
(3, 6, 8, '良渚的草地比想象中舒服，带了一块野餐垫坐到天黑。玉鸟集周末有市集，适合慢慢逛。', '/assets/post-4.jpg,/assets/post-5.jpg', '周末去哪儿', 'PUBLISHED', 24, 2, 1, '2026-11-23 20:12:00'),
(4, 5, 4, '九溪的水声很治愈，但路线比想象中累。建议带登山杖，鞋子一定要防滑。', '/assets/post-6.jpg', '山野之间', 'PUBLISHED', 19, 3, 0, '2026-11-16 17:45:00'),
(5, 3, 3, '拱宸桥的夜景值得专门来一次。桥西直街有几家小店还保留着老杭州的样子。', '/assets/post-7.jpg', '城市夜游', 'PUBLISHED', 31, 1, 2, '2026-11-12 21:02:00'),
(6, 2, 2, '河坊街的葱包桧和定胜糕，边走边吃才是正确打开方式。', '/assets/post-8.jpg', '杭州味道', 'PUBLISHED', 42, 6, 3, '2026-11-09 19:30:00'),
(7, 5, NULL, '今天试了一条新路线，写到一半发现有个词不太合适，先存草稿。', NULL, '城市观察', 'PENDING', 0, 0, 0, '2026-12-01 10:00:00');

INSERT INTO post_like (post_id, user_id) VALUES (1, 3), (1, 4), (1, 6), (2, 2), (2, 3), (2, 5), (3, 2), (4, 3), (5, 4), (6, 3);

INSERT INTO post_comment (post_id, user_id, parent_id, content, status, created_at) VALUES
(1, 3, NULL, '这个时间点确实好，上周去也遇到了很漂亮的夕光。', 'PUBLISHED', '2026-11-29 19:01:00'),
(1, 4, NULL, '梧桐黄了吗？我周末也想去。', 'PUBLISHED', '2026-11-29 20:12:00'),
(2, 3, NULL, '六十年，太浪漫了。', 'PUBLISHED', '2026-11-30 17:20:00'),
(2, 5, NULL, '这家咖啡我也去过，靠窗位置很好。', 'PUBLISHED', '2026-12-01 09:15:00'),
(3, 2, NULL, '下次一起！', 'PUBLISHED', '2026-11-24 08:50:00');

INSERT INTO report (reporter_id, target_type, target_id, reason, detail, status, result, handled_by, created_at, handled_at) VALUES
(5, 'POST', 6, '内容不实', '疑似广告推广，请核实。', 'PENDING', NULL, NULL, '2026-12-01 09:30:00', NULL),
(2, 'TEAM', 1, '恶意放鸽子', '队长临时更改集合时间。', 'RESOLVED', '已联系双方，队伍正常进行。', 1, '2026-11-30 12:00:00', '2026-11-30 15:20:00');

INSERT INTO notification (user_id, type, title, content, read_flag, created_at) VALUES
(2, 'TEAM', '入队申请已提交', '你申请加入「周日北山街，边走边拍」，等待队长审批。', FALSE, '2026-12-01 18:00:00'),
(2, 'CREDIT', '信用分变动', '你完成了「河坊街吃货局」，信用分 +1。', TRUE, '2026-11-28 21:00:00'),
(2, 'SYSTEM', '欢迎来到巷游', '完善兴趣标签，获得更懂你的路线推荐。', TRUE, '2026-11-01 09:00:00'),
(3, 'TEAM', '新的入队申请', '林小满申请加入你的队伍。', FALSE, '2026-12-01 18:00:05'),
(4, 'COUPON', '附近有优惠券', '你在武康大楼附近，领取「梧桐面包房」9 折券。', FALSE, '2026-12-05 14:10:00');

INSERT INTO merchant (id, name, category, contact, phone, address, lat, lng, description, status) VALUES
(1, '山间咖啡', '咖啡', '陈店长', '0571-88880001', '杭州市西湖区北山街28号', 30.25600, 120.14200, '北山街边的社区咖啡馆，手冲和桂花拿铁是招牌。', 'ACTIVE'),
(2, '梧桐面包房', '烘焙', '李店长', '021-66660002', '上海市徐汇区武康路98号', 31.20700, 121.44000, '每天现烤的可颂和酸种面包。', 'ACTIVE'),
(3, '宋韵茶事', '茶饮', '周主理人', '0571-88880003', '杭州市上城区河坊街118号', 30.23920, 120.16920, '以宋式点茶为特色的茶空间。', 'ACTIVE'),
(4, '瑞幸咖啡（断桥店）', '咖啡', '瑞幸店长', '0571-88880004', '杭州市西湖区北山街1号（断桥残雪旁）', 30.25925, 120.14835, 'luckin coffee 瑞幸咖啡 · 断桥残雪店（平台演示合作商家）', 'ACTIVE');

INSERT INTO coupon_template (id, merchant_id, title, discount_desc, total, claimed, used_count, expire_at, commission_rate, status) VALUES
(1, 1, '桂花拿铁第二杯半价', '到店出示券码，第二杯桂花拿铁半价', 200, 18, 6, '2027-01-31 23:59:59', 0.08, 'ACTIVE'),
(2, 1, '手冲咖啡立减 10 元', '单杯手冲立减 10 元，不与其他优惠同享', 100, 35, 12, '2027-01-31 23:59:59', 0.10, 'ACTIVE'),
(3, 2, '全场面包 9 折', '到店消费满 30 元享 9 折', 300, 86, 28, '2027-02-28 23:59:59', 0.10, 'ACTIVE'),
(4, 3, '宋式点茶体验券', '原价 128 元体验课，巷游用户 88 元', 50, 11, 4, '2027-03-31 23:59:59', 0.15, 'ACTIVE'),
(5, 3, '茶点拼盘赠饮', '消费茶点拼盘赠桂花乌龙一杯', 80, 9, 3, '2027-01-15 23:59:59', 0.12, 'ACTIVE');

INSERT INTO coupon_template (id, merchant_id, title, discount_desc, total, claimed, used_count, expire_at, commission_rate, status, jump_app_id, jump_path, claim_radius_m) VALUES
(6, 4, '瑞幸咖啡 · 生椰拿铁 9.9 元券', '新客专享：生椰拿铁 9.9 元，到店出示券码核销', 500, 0, 0, '2027-03-31 23:59:59', 0.10, 'ACTIVE', 'wx21c7506e98a2fe75', 'pages/index/index', 1000);

INSERT INTO user_coupon (user_id, coupon_id, code, status, claimed_at, used_at) VALUES
(2, 1, 'CW202612010001', 'UNUSED', '2026-12-01 12:00:00', NULL),
(2, 4, 'CW202611280002', 'USED', '2026-11-28 18:30:00', '2026-11-28 19:10:00'),
(4, 3, 'CW202612050003', 'UNUSED', '2026-12-05 14:10:00', NULL);

INSERT INTO credit_log (user_id, delta, balance, type, reason, created_at) VALUES
(2, 1, 96, 'TEAM_FINISH', '完成「河坊街吃货局」，履约加分', '2026-11-28 21:00:00'),
(2, -5, 95, 'TEAM_LEAVE', '出发前 24 小时内退出队伍', '2026-11-20 12:00:00'),
(2, -4, 100, 'REPORT', '举报核实：发布内容含不实信息', '2026-11-10 10:00:00'),
(5, -26, 74, 'TEAM_LEAVE', '多次放鸽子，累计扣分', '2026-11-25 16:00:00');

INSERT INTO settlement (merchant_id, period_start, period_end, order_count, total_amount, commission_amount, status, created_at, paid_at) VALUES
(1, '2026-11-01 00:00:00', '2026-11-30 23:59:59', 18, 1260.00, 113.40, 'PAID', '2026-12-01 09:00:00', '2026-12-02 10:00:00'),
(2, '2026-11-01 00:00:00', '2026-11-30 23:59:59', 28, 2380.00, 238.00, 'PENDING', '2026-12-01 09:05:00', NULL),
(3, '2026-11-01 00:00:00', '2026-11-30 23:59:59', 4, 512.00, 76.80, 'PENDING', '2026-12-01 09:10:00', NULL);

INSERT INTO sys_config (config_key, config_value, description) VALUES
('recommend.cfWeight', '0.45', '协同过滤得分权重'),
('recommend.interestWeight', '0.30', '兴趣标签匹配权重'),
('recommend.distanceWeight', '0.15', 'LBS 距离衰减权重'),
('recommend.hotWeight', '0.10', '路线热度权重'),
('recommend.distanceDecayKm', '6.0', '距离衰减尺度（公里）'),
('credit.initScore', '100', '信用分初始值'),
('credit.minTeamScore', '80', '发起组队最低信用分'),
('team.depositCredit', '10', '单次组队冻结信用分'),
('team.leavePenalty', '5', '临近出发退队扣分'),
('post.rateLimitPerHour', '5', '每小时最多发布动态数');

INSERT INTO user_route_behavior (user_id, route_id, type, weight, created_at) VALUES
(2, 1, 'CHECKIN', 3, '2026-11-26 10:12:00'), (2, 2, 'CHECKIN', 3, '2026-11-28 18:30:00'), (2, 1, 'FAVORITE', 2, '2026-11-26 10:20:00'),
(2, 5, 'FAVORITE', 2, '2026-11-27 14:10:00'), (2, 8, 'FAVORITE', 2, '2026-11-29 16:00:00'), (2, 1, 'VIEW', 1, '2026-11-26 09:50:00'),
(2, 3, 'VIEW', 1, '2026-11-30 11:22:00'), (3, 1, 'FAVORITE', 2, '2026-11-26 12:00:00'), (3, 4, 'FAVORITE', 2, '2026-11-27 09:30:00'),
(3, 1, 'CHECKIN', 3, '2026-11-30 09:10:00'), (3, 3, 'VIEW', 1, '2026-11-28 15:40:00'), (3, 5, 'VIEW', 1, '2026-12-01 10:20:00'),
(4, 5, 'CHECKIN', 3, '2026-12-02 08:30:00'), (4, 5, 'FAVORITE', 2, '2026-11-26 19:00:00'), (4, 6, 'FAVORITE', 2, '2026-11-29 13:15:00'),
(4, 5, 'VIEW', 1, '2026-11-26 18:45:00'), (4, 2, 'VIEW', 1, '2026-11-30 20:10:00'), (5, 2, 'CHECKIN', 3, '2026-11-28 18:10:00'),
(5, 2, 'FAVORITE', 2, '2026-11-27 11:00:00'), (5, 4, 'FAVORITE', 2, '2026-11-28 10:00:00'), (5, 1, 'VIEW', 1, '2026-11-29 09:00:00'),
(5, 3, 'VIEW', 1, '2026-11-30 16:20:00'), (6, 8, 'CHECKIN', 3, '2026-11-27 15:30:00'), (6, 8, 'FAVORITE', 2, '2026-11-27 15:40:00'),
(6, 3, 'VIEW', 1, '2026-11-29 10:00:00'), (6, 6, 'VIEW', 1, '2026-12-01 14:40:00'), (2, 4, 'VIEW', 1, '2026-12-01 20:00:00'),
(3, 8, 'VIEW', 1, '2026-12-02 09:10:00'), (4, 1, 'VIEW', 1, '2026-12-02 09:25:00'), (5, 8, 'VIEW', 1, '2026-12-02 10:05:00');

INSERT INTO team_review (team_id, reviewer_id, target_user_id, rating, content, created_at) VALUES
(3, 2, 5, 5, '很会找店，全程气氛很好。', '2026-11-28 21:10:00'),
(3, 5, 2, 5, '队长安排得很合理，下次还来。', '2026-11-28 21:15:00');
