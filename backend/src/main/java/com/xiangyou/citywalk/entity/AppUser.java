package com.xiangyou.citywalk.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("app_user")
public class AppUser {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String openid;
    private String unionid;
    private String username;
    private String password;
    private String nickname;
    private String avatar;
    private String phone;
    private String realName;
    private String idCardMasked;
    private Boolean verified;
    private String role;
    private Integer creditScore;
    private Integer creditFrozen;
    private Integer vipLevel;
    private LocalDateTime vipExpireAt;
    private String city;
    private String bio;
    private String status;
    private LocalDateTime lastLoginAt;
    private String lastLoginIp;
    private Long merchantId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
