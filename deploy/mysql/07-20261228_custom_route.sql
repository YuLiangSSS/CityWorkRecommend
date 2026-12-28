-- 2026-12-28：VIP 自定义路线审核字段
ALTER TABLE cw_route ADD COLUMN audit_reason VARCHAR(500) NULL;
