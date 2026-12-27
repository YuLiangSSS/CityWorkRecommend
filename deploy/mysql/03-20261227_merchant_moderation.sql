-- 2026-12-27：商家端 + 附近优惠券弹窗 数据结构迁移
-- 适用于已经跑过 01-schema.sql 的云托管 MySQL 5.7（只需执行一次）

ALTER TABLE app_user ADD COLUMN merchant_id BIGINT NULL;
ALTER TABLE coupon_template ADD COLUMN jump_app_id VARCHAR(80) DEFAULT '';
ALTER TABLE coupon_template ADD COLUMN jump_path VARCHAR(255) DEFAULT '';
ALTER TABLE coupon_template ADD COLUMN claim_radius_m INT DEFAULT 1000;

-- 商家端演示账号 username=luckin / password=luckin123（{noop} 明文演示模式）
INSERT INTO app_user (id, openid, username, password, nickname, avatar, phone, verified, role, credit_score, credit_frozen, vip_level, city, bio, status, merchant_id)
VALUES (9, 'merchant-luckin', 'luckin', '{noop}luckin123', '瑞幸咖啡商家端', '/assets/avatar-default.png', '0571-88880004', TRUE, 'MERCHANT', 100, 0, 0, '杭州', '瑞幸咖啡（断桥店）商家账号', 'ACTIVE', 4);

INSERT INTO merchant (id, name, category, contact, phone, address, lat, lng, description, status)
VALUES (4, '瑞幸咖啡（断桥店）', '咖啡', '瑞幸店长', '0571-88880004', '杭州市西湖区北山街1号（断桥残雪旁）', 30.25925, 120.14835, 'luckin coffee 瑞幸咖啡 · 断桥残雪店（平台演示合作商家）', 'ACTIVE');

INSERT INTO coupon_template (id, merchant_id, title, discount_desc, total, claimed, used_count, expire_at, commission_rate, status, jump_app_id, jump_path, claim_radius_m)
VALUES (6, 4, '瑞幸咖啡 · 生椰拿铁 9.9 元券', '新客专享：生椰拿铁 9.9 元，到店出示券码核销', 500, 0, 0, '2027-03-31 23:59:59', 0.10, 'ACTIVE', 'wx21c7506e98a2fe75', 'pages/index/index', 1000);
