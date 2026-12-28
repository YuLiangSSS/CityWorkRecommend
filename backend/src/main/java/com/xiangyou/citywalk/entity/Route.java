package com.xiangyou.citywalk.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("cw_route")
public class Route {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String title;
    private String subtitle;
    private String coverUrl;
    private String city;
    private String description;
    private Integer durationMin;
    private BigDecimal distanceKm;
    private String difficulty;
    private Integer calories;
    private String tags;
    private String status;
    private String auditReason;
    private Boolean official;
    private Long creatorId;
    private Integer viewCount;
    private Integer favoriteCount;
    private Integer checkinCount;
    private Double hotScore;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
