package com.xiangyou.citywalk.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class DfaFilterTest {

    private final DfaFilter filter = new DfaFilter();

    @Test
    void detectsSensitiveWords() {
        assertTrue(filter.containsSensitive("这里有刷单兼职，加微信详聊"));
        assertFalse(filter.containsSensitive("周末去北山街散步，喝一杯咖啡"));
    }

    @Test
    void sanitizesMatchedWords() {
        String result = filter.sanitize("拒绝诈骗和赌博");
        assertFalse(result.contains("诈骗"));
        assertFalse(result.contains("赌博"));
        assertTrue(result.contains("*"));
    }
}
