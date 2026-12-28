CREATE TABLE IF NOT EXISTS app_user (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    openid VARCHAR(80),
    unionid VARCHAR(80),
    username VARCHAR(60),
    password VARCHAR(120),
    nickname VARCHAR(60) NOT NULL,
    avatar VARCHAR(255),
    phone VARCHAR(30),
    real_name VARCHAR(60),
    id_card_masked VARCHAR(40),
    verified BOOLEAN DEFAULT FALSE,
    role VARCHAR(20) DEFAULT 'USER',
    credit_score INT DEFAULT 100,
    credit_frozen INT DEFAULT 0,
    vip_level INT DEFAULT 0,
    vip_expire_at DATETIME,
    city VARCHAR(60),
    bio VARCHAR(300),
    status VARCHAR(20) DEFAULT 'ACTIVE',
    last_login_at DATETIME,
    last_login_ip VARCHAR(50),
    merchant_id BIGINT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_user_openid UNIQUE (openid),
    CONSTRAINT uk_user_username UNIQUE (username)
);

CREATE TABLE IF NOT EXISTS user_interest (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    tag VARCHAR(40) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_interest UNIQUE (user_id, tag)
);

CREATE TABLE IF NOT EXISTS cw_route (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(120) NOT NULL,
    subtitle VARCHAR(200),
    cover_url VARCHAR(255),
    city VARCHAR(60) NOT NULL,
    description VARCHAR(2000),
    duration_min INT DEFAULT 90,
    distance_km DECIMAL(6,2) DEFAULT 3.00,
    difficulty VARCHAR(20) DEFAULT '轻松',
    calories INT DEFAULT 200,
    tags VARCHAR(255),
    status VARCHAR(20) DEFAULT 'PUBLISHED',
    audit_reason VARCHAR(500),
    official BOOLEAN DEFAULT TRUE,
    creator_id BIGINT,
    view_count INT DEFAULT 0,
    favorite_count INT DEFAULT 0,
    checkin_count INT DEFAULT 0,
    hot_score DOUBLE DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS route_spot (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    route_id BIGINT NOT NULL,
    seq_no INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    address VARCHAR(255),
    lat DOUBLE NOT NULL,
    lng DOUBLE NOT NULL,
    description VARCHAR(800),
    image_url VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS user_favorite (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    route_id BIGINT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_favorite UNIQUE (user_id, route_id)
);

CREATE TABLE IF NOT EXISTS team (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    route_id BIGINT NOT NULL,
    leader_id BIGINT NOT NULL,
    title VARCHAR(120) NOT NULL,
    city VARCHAR(60),
    meeting_point VARCHAR(200),
    meeting_lat DOUBLE,
    meeting_lng DOUBLE,
    start_time DATETIME NOT NULL,
    max_members INT DEFAULT 6,
    current_members INT DEFAULT 1,
    status VARCHAR(20) DEFAULT 'RECRUITING',
    deposit_credit INT DEFAULT 10,
    description VARCHAR(800),
    reminder_sent BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS team_member (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    team_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    role VARCHAR(20) DEFAULT 'MEMBER',
    status VARCHAR(20) DEFAULT 'PENDING',
    message VARCHAR(300),
    deposit_frozen INT DEFAULT 0,
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewed_at DATETIME,
    CONSTRAINT uk_team_member UNIQUE (team_id, user_id)
);

CREATE TABLE IF NOT EXISTS chat_message (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    team_id BIGINT NOT NULL,
    sender_id BIGINT NOT NULL,
    sender_name VARCHAR(60),
    type VARCHAR(20) DEFAULT 'TEXT',
    content VARCHAR(2000),
    duration_ms INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS checkin (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    route_id BIGINT NOT NULL,
    spot_id BIGINT NOT NULL,
    team_id BIGINT,
    lat DOUBLE,
    lng DOUBLE,
    distance_m DOUBLE,
    accuracy DOUBLE,
    status VARCHAR(20) DEFAULT 'SUCCESS',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS post (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    route_id BIGINT,
    content VARCHAR(3000) NOT NULL,
    images VARCHAR(2000),
    topic VARCHAR(60),
    status VARCHAR(20) DEFAULT 'PUBLISHED',
    audit_reason VARCHAR(300),
    like_count INT DEFAULT 0,
    comment_count INT DEFAULT 0,
    repost_count INT DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS post_like (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    post_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_post_like UNIQUE (post_id, user_id)
);

CREATE TABLE IF NOT EXISTS post_comment (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    post_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    parent_id BIGINT,
    content VARCHAR(1000) NOT NULL,
    status VARCHAR(20) DEFAULT 'PUBLISHED',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS report (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reporter_id BIGINT NOT NULL,
    target_type VARCHAR(20) NOT NULL,
    target_id BIGINT NOT NULL,
    reason VARCHAR(120) NOT NULL,
    detail VARCHAR(800),
    status VARCHAR(20) DEFAULT 'PENDING',
    result VARCHAR(500),
    auto_status VARCHAR(20),
    auto_result VARCHAR(500),
    auto_at DATETIME,
    action VARCHAR(40),
    action_result VARCHAR(500),
    handled_by BIGINT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    handled_at DATETIME
);

CREATE TABLE IF NOT EXISTS user_block (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    blocker_id BIGINT NOT NULL,
    blocked_id BIGINT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_user_block UNIQUE (blocker_id, blocked_id)
);

CREATE TABLE IF NOT EXISTS notification (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    type VARCHAR(40),
    title VARCHAR(120),
    content VARCHAR(1000),
    read_flag BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS merchant (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    category VARCHAR(60),
    contact VARCHAR(60),
    phone VARCHAR(30),
    address VARCHAR(255),
    lat DOUBLE,
    lng DOUBLE,
    description VARCHAR(500),
    status VARCHAR(20) DEFAULT 'ACTIVE',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS coupon_template (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    merchant_id BIGINT NOT NULL,
    title VARCHAR(120) NOT NULL,
    discount_desc VARCHAR(200),
    total INT DEFAULT 100,
    claimed INT DEFAULT 0,
    used_count INT DEFAULT 0,
    expire_at DATETIME,
    commission_rate DECIMAL(6,4) DEFAULT 0.10,
    status VARCHAR(20) DEFAULT 'ACTIVE',
    jump_app_id VARCHAR(80) DEFAULT '',
    jump_path VARCHAR(255) DEFAULT '',
    claim_radius_m INT DEFAULT 1000,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_coupon (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    coupon_id BIGINT NOT NULL,
    code VARCHAR(40) NOT NULL,
    status VARCHAR(20) DEFAULT 'UNUSED',
    claimed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    used_at DATETIME,
    CONSTRAINT uk_user_coupon UNIQUE (user_id, coupon_id)
);

CREATE TABLE IF NOT EXISTS credit_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    delta INT NOT NULL,
    balance INT NOT NULL,
    type VARCHAR(40),
    reason VARCHAR(300),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS settlement (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    merchant_id BIGINT NOT NULL,
    period_start DATETIME,
    period_end DATETIME,
    order_count INT DEFAULT 0,
    total_amount DECIMAL(10,2) DEFAULT 0,
    commission_amount DECIMAL(10,2) DEFAULT 0,
    status VARCHAR(20) DEFAULT 'PENDING',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    paid_at DATETIME
);

CREATE TABLE IF NOT EXISTS sys_config (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    config_key VARCHAR(80) NOT NULL,
    config_value VARCHAR(500),
    description VARCHAR(255),
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_sys_config UNIQUE (config_key)
);

CREATE TABLE IF NOT EXISTS user_route_behavior (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    route_id BIGINT NOT NULL,
    type VARCHAR(20) NOT NULL,
    weight DOUBLE DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS team_review (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    team_id BIGINT NOT NULL,
    reviewer_id BIGINT NOT NULL,
    target_user_id BIGINT NOT NULL,
    rating INT NOT NULL,
    content VARCHAR(500),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_team_review UNIQUE (team_id, reviewer_id, target_user_id)
);

CREATE TABLE IF NOT EXISTS audit_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    admin_id BIGINT NOT NULL,
    action VARCHAR(80) NOT NULL,
    target_type VARCHAR(40),
    target_id BIGINT,
    detail VARCHAR(1000),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS vip_order (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    plan_id VARCHAR(40) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) DEFAULT 'PAID',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_route_city ON cw_route(city);
CREATE INDEX IF NOT EXISTS idx_spot_route ON route_spot(route_id);
CREATE INDEX IF NOT EXISTS idx_team_status ON team(status);
CREATE INDEX IF NOT EXISTS idx_team_route ON team(route_id);
CREATE INDEX IF NOT EXISTS idx_checkin_user ON checkin(user_id);
CREATE INDEX IF NOT EXISTS idx_post_status ON post(status);
CREATE INDEX IF NOT EXISTS idx_notice_user ON notification(user_id);
CREATE INDEX IF NOT EXISTS idx_user_block_blocker ON user_block(blocker_id);

-- 2026-12-28 举报流程升级：已有 H2 数据文件补列（新库在上面 CREATE TABLE 已包含）
ALTER TABLE report ADD COLUMN IF NOT EXISTS auto_status VARCHAR(20);
ALTER TABLE report ADD COLUMN IF NOT EXISTS auto_result VARCHAR(500);
ALTER TABLE report ADD COLUMN IF NOT EXISTS auto_at DATETIME;
ALTER TABLE report ADD COLUMN IF NOT EXISTS action VARCHAR(40);
ALTER TABLE report ADD COLUMN IF NOT EXISTS action_result VARCHAR(500);
ALTER TABLE chat_message ADD COLUMN IF NOT EXISTS duration_ms INT DEFAULT 0;
ALTER TABLE cw_route ADD COLUMN IF NOT EXISTS audit_reason VARCHAR(500);
