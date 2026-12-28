package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.entity.AppUser;
import com.xiangyou.citywalk.entity.UserBlock;
import com.xiangyou.citywalk.mapper.AppUserMapper;
import com.xiangyou.citywalk.mapper.UserBlockMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

/**
 * 用户侧「拉黑」：拉黑后我这边不再看到对方的动态/评论，也不再允许对其动态互动。
 * 只影响拉黑发起人的视角，不是全站封禁。
 */
@Service
@RequiredArgsConstructor
public class UserBlockService {

    private final UserBlockMapper blockMapper;
    private final AppUserMapper userMapper;

    public List<Long> blockedIds(Long blockerId) {
        if (blockerId == null) return List.of();
        return blockMapper.selectList(new LambdaQueryWrapper<UserBlock>().eq(UserBlock::getBlockerId, blockerId))
                .stream().map(UserBlock::getBlockedId).filter(Objects::nonNull).collect(Collectors.toList());
    }

    public boolean isBlocked(Long blockerId, Long blockedId) {
        if (blockerId == null || blockedId == null) return false;
        return blockMapper.selectCount(new LambdaQueryWrapper<UserBlock>()
                .eq(UserBlock::getBlockerId, blockerId).eq(UserBlock::getBlockedId, blockedId)) > 0;
    }

    public List<Map<String, Object>> list(Long blockerId) {
        List<Map<String, Object>> result = new ArrayList<>();
        if (blockerId == null) return result;
        for (UserBlock block : blockMapper.selectList(new LambdaQueryWrapper<UserBlock>()
                .eq(UserBlock::getBlockerId, blockerId).orderByDesc(UserBlock::getCreatedAt))) {
            AppUser user = userMapper.selectById(block.getBlockedId());
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", block.getBlockedId());
            m.put("nickname", user == null ? "已注销用户" : user.getNickname());
            m.put("avatar", user == null ? null : user.getAvatar());
            m.put("city", user == null ? null : user.getCity());
            m.put("blockedAt", block.getCreatedAt());
            result.add(m);
        }
        return result;
    }

    @Transactional
    public Map<String, Object> block(Long blockerId, Long blockedId) {
        if (blockedId == null) throw new BizException("请选择要拉黑的用户");
        if (Objects.equals(blockerId, blockedId)) throw new BizException("不能拉黑自己");
        AppUser target = userMapper.selectById(blockedId);
        if (target == null || "DELETED".equals(target.getStatus())) throw new BizException(404, "用户不存在");
        UserBlock existing = blockMapper.selectOne(new LambdaQueryWrapper<UserBlock>()
                .eq(UserBlock::getBlockerId, blockerId).eq(UserBlock::getBlockedId, blockedId));
        if (existing == null) {
            UserBlock block = new UserBlock();
            block.setBlockerId(blockerId);
            block.setBlockedId(blockedId);
            block.setCreatedAt(LocalDateTime.now());
            blockMapper.insert(block);
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("blocked", true);
        result.put("userId", blockedId);
        return result;
    }

    @Transactional
    public Map<String, Object> unblock(Long blockerId, Long blockedId) {
        blockMapper.delete(new LambdaQueryWrapper<UserBlock>()
                .eq(UserBlock::getBlockerId, blockerId).eq(UserBlock::getBlockedId, blockedId));
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("blocked", false);
        result.put("userId", blockedId);
        return result;
    }
}
