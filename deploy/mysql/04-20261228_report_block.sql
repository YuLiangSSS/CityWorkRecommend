-- 2026-12-28：举报自动审核分流 + 用户拉黑（适用于已跑过 01-schema.sql 的库，只需执行一次）

ALTER TABLE report ADD COLUMN auto_status VARCHAR(20) NULL;
ALTER TABLE report ADD COLUMN auto_result VARCHAR(500) NULL;
ALTER TABLE report ADD COLUMN auto_at DATETIME NULL;
ALTER TABLE report ADD COLUMN action VARCHAR(40) NULL;
ALTER TABLE report ADD COLUMN action_result VARCHAR(500) NULL;

CREATE TABLE IF NOT EXISTS user_block (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    blocker_id BIGINT NOT NULL,
    blocked_id BIGINT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_user_block UNIQUE (blocker_id, blocked_id),
    KEY idx_user_block_blocker (blocker_id)
);
