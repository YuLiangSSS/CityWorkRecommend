package com.xiangyou.citywalk.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("post")
public class Post {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long userId;
    private Long routeId;
    private String content;
    private String images;
    private String topic;
    private String status;
    private String auditReason;
    private Integer likeCount;
    private Integer commentCount;
    private Integer repostCount;
    private LocalDateTime createdAt;
}
