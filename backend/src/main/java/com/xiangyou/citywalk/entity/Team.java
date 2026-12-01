package com.xiangyou.citywalk.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("team")
public class Team {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long routeId;
    private Long leaderId;
    private String title;
    private String city;
    private String meetingPoint;
    private Double meetingLat;
    private Double meetingLng;
    private LocalDateTime startTime;
    private Integer maxMembers;
    private Integer currentMembers;
    private String status;
    private Integer depositCredit;
    private String description;
    private Boolean reminderSent;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
