-- 2026-12-28：队内聊天语音消息（语音时长 ms）
ALTER TABLE chat_message ADD COLUMN duration_ms INT DEFAULT 0;
