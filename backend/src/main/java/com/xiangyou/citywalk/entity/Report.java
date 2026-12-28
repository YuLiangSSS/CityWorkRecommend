package com.xiangyou.citywalk.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("report")
public class Report {
    @TableId(type = IdType.AUTO)
    private Long id;
    private Long reporterId;
    private String targetType;
    private Long targetId;
    private String reason;
    private String detail;
    private String status;
    private String result;
    private String autoStatus;
    private String autoResult;
    private LocalDateTime autoAt;
    private String action;
    private String actionResult;
    private Long handledBy;
    private LocalDateTime createdAt;
    private LocalDateTime handledAt;
}
