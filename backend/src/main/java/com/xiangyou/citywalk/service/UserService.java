package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.entity.*;
import com.xiangyou.citywalk.mapper.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class UserService {

    private final AppUserMapper userMapper;
    private final UserInterestMapper interestMapper;
    private final CreditLogMapper creditLogMapper;
    private final CheckinMapper checkinMapper;
    private final PostMapper postMapper;
    private final UserFavoriteMapper favoriteMapper;
    private final TeamMemberMapper teamMemberMapper;
    private final AuthService authService;
    private final CreditService creditService;
    private final SmsService smsService;
    private final UserBlockService userBlockService;

    private static final Pattern PHONE = Pattern.compile("^1[3-9]\\d{9}$");
    private static final Pattern ID_CARD = Pattern.compile("^\\d{17}[\\dXx]$");

    public AppUser require(Long id) {
        AppUser user = userMapper.selectById(id);
        if (user == null || "DELETED".equals(user.getStatus())) {
            throw new BizException(404, "用户不存在");
        }
        return user;
    }

    public Map<String, Object> me(Long userId) {
        AppUser user = require(userId);
        Map<String, Object> view = authService.basicView(user);
        view.put("creditLevel", creditService.level(user.getCreditScore()));
        view.put("availableCredit", creditService.available(user));
        view.put("stats", stats(userId));
        return view;
    }

    @Transactional
    public Map<String, Object> update(Long userId, Map<String, Object> body) {
        AppUser user = require(userId);
        if (body.containsKey("nickname")) user.setNickname(str(body.get("nickname")));
        if (body.containsKey("avatar")) user.setAvatar(str(body.get("avatar")));
        if (body.containsKey("city")) user.setCity(str(body.get("city")));
        if (body.containsKey("bio")) user.setBio(str(body.get("bio")));
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        return authService.basicView(user);
    }

    @Transactional
    public List<String> saveInterests(Long userId, List<String> tags) {
        interestMapper.delete(new LambdaQueryWrapper<UserInterest>().eq(UserInterest::getUserId, userId));
        if (tags != null) {
            for (String tag : tags.stream().filter(Objects::nonNull).distinct().limit(12).collect(Collectors.toList())) {
                UserInterest interest = new UserInterest();
                interest.setUserId(userId);
                interest.setTag(tag.trim());
                interest.setCreatedAt(LocalDateTime.now());
                interestMapper.insert(interest);
            }
        }
        return interestMapper.selectList(new LambdaQueryWrapper<UserInterest>()
                        .eq(UserInterest::getUserId, userId))
                .stream().map(UserInterest::getTag).collect(Collectors.toList());
    }

    public List<String> interests(Long userId) {
        return interestMapper.selectList(new LambdaQueryWrapper<UserInterest>()
                        .eq(UserInterest::getUserId, userId))
                .stream().map(UserInterest::getTag).collect(Collectors.toList());
    }

    @Transactional
    public Map<String, Object> bindPhone(Long userId, String phone, String code) {
        if (phone == null || !PHONE.matcher(phone).matches()) {
            throw new BizException("请输入正确的手机号");
        }
        smsService.verify(phone, code);
        AppUser user = require(userId);
        user.setPhone(phone);
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        return authService.basicView(user);
    }

    @Transactional
    public Map<String, Object> verifyRealName(Long userId, String realName, String idCard, String phone, String code) {
        if (realName == null || realName.trim().length() < 2) {
            throw new BizException("请输入真实姓名");
        }
        if (idCard == null || !ID_CARD.matcher(idCard).matches()) {
            throw new BizException("身份证号格式不正确");
        }
        if (phone == null || !PHONE.matcher(phone).matches()) {
            throw new BizException("请输入正确的手机号");
        }
        smsService.verify(phone, code);
        AppUser user = require(userId);
        user.setRealName(realName.trim());
        user.setPhone(phone);
        user.setIdCardMasked(idCard.substring(0, 4) + "**********" + idCard.substring(idCard.length() - 4));
        user.setVerified(true);
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
        Map<String, Object> result = authService.basicView(user);
        result.put("idCardMasked", user.getIdCardMasked());
        return result;
    }

    public Map<String, Object> otherProfile(Long id) {
        return otherProfile(id, null);
    }

    public Map<String, Object> otherProfile(Long id, Long viewerId) {
        AppUser user = require(id);
        Map<String, Object> view = new HashMap<>();
        view.put("id", user.getId());
        view.put("nickname", user.getNickname());
        view.put("avatar", user.getAvatar());
        view.put("verified", user.getVerified());
        view.put("creditScore", user.getCreditScore());
        view.put("creditLevel", creditService.level(user.getCreditScore()));
        view.put("level", "Lv." + Math.max(1, Math.min(9, (user.getCreditScore() == null ? 100 : user.getCreditScore()) / 18 + 1)));
        view.put("vipLevel", user.getVipLevel());
        view.put("city", user.getCity());
        view.put("bio", user.getBio());
        view.put("interests", interests(id));
        view.put("stats", stats(id));
        view.put("createdAt", user.getCreatedAt());
        view.put("isSelf", viewerId != null && Objects.equals(viewerId, id));
        view.put("blocked", viewerId != null && userBlockService.isBlocked(viewerId, id));
        return view;
    }

    public Map<String, Object> stats(Long userId) {
        Map<String, Object> map = new HashMap<>();
        map.put("checkins", checkinMapper.selectCount(new LambdaQueryWrapper<Checkin>().eq(Checkin::getUserId, userId)));
        map.put("posts", postMapper.selectCount(new LambdaQueryWrapper<Post>().eq(Post::getUserId, userId)
                .eq(Post::getStatus, "PUBLISHED")));
        map.put("favorites", favoriteMapper.selectCount(new LambdaQueryWrapper<UserFavorite>().eq(UserFavorite::getUserId, userId)));
        map.put("teams", teamMemberMapper.selectCount(new LambdaQueryWrapper<TeamMember>()
                .eq(TeamMember::getUserId, userId).eq(TeamMember::getStatus, "APPROVED")));
        int likes = postMapper.selectList(new LambdaQueryWrapper<Post>().eq(Post::getUserId, userId))
                .stream().mapToInt(p -> p.getLikeCount() == null ? 0 : p.getLikeCount()).sum();
        map.put("likes", likes);
        return map;
    }

    public PageResult<CreditLog> creditLogs(Long userId, int page, int size) {
        return PageResult.of(creditLogMapper.selectPage(new Page<>(page, size),
                new LambdaQueryWrapper<CreditLog>().eq(CreditLog::getUserId, userId)
                        .orderByDesc(CreditLog::getCreatedAt)));
    }

    @Transactional
    public void deleteAccount(Long userId) {
        AppUser user = require(userId);
        user.setNickname("已注销用户");
        user.setAvatar("/assets/avatar-default.png");
        user.setPhone(null);
        user.setRealName(null);
        user.setIdCardMasked(null);
        user.setVerified(false);
        user.setOpenid("deleted_" + userId + "_" + UUID.randomUUID().toString().substring(0, 8));
        user.setBio("");
        user.setStatus("DELETED");
        user.setUpdatedAt(LocalDateTime.now());
        userMapper.updateById(user);
    }

    private String str(Object value) {
        return value == null ? "" : String.valueOf(value);
    }
}
