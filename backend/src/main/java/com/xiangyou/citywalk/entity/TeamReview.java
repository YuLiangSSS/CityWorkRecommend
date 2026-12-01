package com.xiangyou.citywalk.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("team_review")
public class TeamReview {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long teamId;
    private Long reviewerId;
    private Long targetUserId;
    private Integer rating;
    private String content;
    private LocalDateTime createdAt;
}
