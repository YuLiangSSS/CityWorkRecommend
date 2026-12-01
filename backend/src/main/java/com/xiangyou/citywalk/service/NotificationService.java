package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.xiangyou.citywalk.common.PageResult;
import com.xiangyou.citywalk.entity.Notification;
import com.xiangyou.citywalk.mapper.NotificationMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationMapper notificationMapper;

    public void send(Long userId, String type, String title, String content) {
        Notification n = new Notification();
        n.setUserId(userId);
        n.setType(type);
        n.setTitle(title);
        n.setContent(content);
        n.setReadFlag(false);
        n.setCreatedAt(LocalDateTime.now());
        notificationMapper.insert(n);
    }

    public PageResult<Notification> list(Long userId, int page, int size) {
        Page<Notification> p = notificationMapper.selectPage(new Page<>(page, size),
                new LambdaQueryWrapper<Notification>().eq(Notification::getUserId, userId)
                        .orderByDesc(Notification::getCreatedAt));
        return PageResult.of(p);
    }

    public long unread(Long userId) {
        return notificationMapper.selectCount(new LambdaQueryWrapper<Notification>()
                .eq(Notification::getUserId, userId).eq(Notification::getReadFlag, false));
    }

    public void read(Long userId, Long id) {
        Notification n = notificationMapper.selectById(id);
        if (n != null && n.getUserId().equals(userId)) {
            n.setReadFlag(true);
            notificationMapper.updateById(n);
        }
    }

    public void readAll(Long userId) {
        Notification update = new Notification();
        update.setReadFlag(true);
        notificationMapper.update(update, new LambdaQueryWrapper<Notification>()
                .eq(Notification::getUserId, userId).eq(Notification::getReadFlag, false));
    }
}
