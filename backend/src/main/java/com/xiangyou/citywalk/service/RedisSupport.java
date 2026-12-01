package com.xiangyou.citywalk.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Redis 能力封装：Redis 不可用时自动降级到本地内存，保证毕业设计演示环境开箱可跑。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RedisSupport {

    private final StringRedisTemplate redisTemplate;
    private final Map<String, Long> localLocks = new ConcurrentHashMap<>();
    private final Map<String, Double> localHot = new ConcurrentHashMap<>();

    public boolean tryLock(String key, Duration ttl) {
        try {
            Boolean ok = redisTemplate.opsForValue().setIfAbsent(key, "1", ttl);
            if (Boolean.TRUE.equals(ok)) {
                return true;
            }
        } catch (Exception e) {
            log.debug("Redis unavailable, local lock fallback: {}", e.getMessage());
        }
        long now = System.currentTimeMillis();
        return localLocks.compute(key, (k, expire) -> {
            if (expire == null || expire < now) {
                return now + ttl.toMillis();
            }
            return expire;
        }) == now + ttl.toMillis();
    }

    public void unlock(String key) {
        try {
            redisTemplate.delete(key);
        } catch (Exception ignored) {
        }
        localLocks.remove(key);
    }

    public void addHot(Long routeId, double delta) {
        try {
            redisTemplate.opsForZSet().incrementScore("citywalk:route:hot", String.valueOf(routeId), delta);
        } catch (Exception ignored) {
        }
        localHot.merge(String.valueOf(routeId), delta, Double::sum);
    }

    public Set<String> topHot(int limit) {
        try {
            Set<String> ids = redisTemplate.opsForZSet().reverseRange("citywalk:route:hot", 0, limit - 1);
            if (ids != null && !ids.isEmpty()) {
                return ids;
            }
        } catch (Exception ignored) {
        }
        return localHot.entrySet().stream()
                .sorted((a, b) -> Double.compare(b.getValue(), a.getValue()))
                .limit(limit)
                .map(Map.Entry::getKey)
                .collect(java.util.stream.Collectors.toCollection(java.util.LinkedHashSet::new));
    }
}
