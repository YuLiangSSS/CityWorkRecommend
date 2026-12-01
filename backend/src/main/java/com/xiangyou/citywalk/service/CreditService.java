package com.xiangyou.citywalk.service;

import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.entity.AppUser;
import com.xiangyou.citywalk.entity.CreditLog;
import com.xiangyou.citywalk.mapper.AppUserMapper;
import com.xiangyou.citywalk.mapper.CreditLogMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class CreditService {

    private final AppUserMapper userMapper;
    private final CreditLogMapper creditLogMapper;

    public int available(AppUser user) {
        int score = user.getCreditScore() == null ? 100 : user.getCreditScore();
        int frozen = user.getCreditFrozen() == null ? 0 : user.getCreditFrozen();
        return Math.max(0, score - frozen);
    }

    public String level(int score) {
        if (score >= 90) return "优秀";
        if (score >= 80) return "良好";
        return "受限";
    }

    public Map<String, Object> summary(AppUser user) {
        int score = user.getCreditScore() == null ? 100 : user.getCreditScore();
        int frozen = user.getCreditFrozen() == null ? 0 : user.getCreditFrozen();
        Map<String, Object> map = new HashMap<>();
        map.put("score", score);
        map.put("frozen", frozen);
        map.put("available", Math.max(0, score - frozen));
        map.put("level", level(score));
        map.put("canCreateTeam", score >= 80 && "ACTIVE".equals(user.getStatus()));
        map.put("initScore", 100);
        map.put("minTeamScore", 80);
        return map;
    }

    @Transactional
    public void freeze(Long userId, int amount, String reason) {
        AppUser user = mustUser(userId);
        if (available(user) < amount) {
            throw new BizException("可用信用分不足，无法冻结契约金");
        }
        int frozen = (user.getCreditFrozen() == null ? 0 : user.getCreditFrozen()) + amount;
        user.setCreditFrozen(frozen);
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        log(userId, 0, user.getCreditScore(), "FREEZE", reason);
    }

    @Transactional
    public void release(Long userId, int amount, String reason) {
        AppUser user = mustUser(userId);
        int frozen = Math.max(0, (user.getCreditFrozen() == null ? 0 : user.getCreditFrozen()) - amount);
        user.setCreditFrozen(frozen);
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        log(userId, 0, user.getCreditScore(), "UNFREEZE", reason);
    }

    @Transactional
    public void settleFrozen(Long userId, int frozenAmount, int deduct, String reason) {
        AppUser user = mustUser(userId);
        int frozen = Math.max(0, (user.getCreditFrozen() == null ? 0 : user.getCreditFrozen()) - frozenAmount);
        int score = Math.max(0, (user.getCreditScore() == null ? 100 : user.getCreditScore()) - deduct);
        user.setCreditFrozen(frozen);
        user.setCreditScore(score);
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        if (deduct != 0) {
            log(userId, -deduct, score, "PENALTY", reason);
        } else {
            log(userId, 0, score, "SETTLE", reason);
        }
    }

    @Transactional
    public void adjust(Long userId, int delta, String reason) {
        AppUser user = mustUser(userId);
        int score = Math.max(0, Math.min(120, (user.getCreditScore() == null ? 100 : user.getCreditScore()) + delta));
        user.setCreditScore(score);
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        log(userId, delta, score, "ADMIN", reason);
    }

    private void log(Long userId, int delta, int balance, String type, String reason) {
        CreditLog log = new CreditLog();
        log.setUserId(userId);
        log.setDelta(delta);
        log.setBalance(balance);
        log.setType(type);
        log.setReason(reason);
        log.setCreatedAt(LocalDateTime.now());
        creditLogMapper.insert(log);
    }

    private AppUser mustUser(Long userId) {
        AppUser user = userMapper.selectById(userId);
        if (user == null) {
            throw new BizException(404, "用户不存在");
        }
        return user;
    }
}
