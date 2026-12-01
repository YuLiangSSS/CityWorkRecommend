package com.xiangyou.citywalk.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xiangyou.citywalk.common.BizException;
import com.xiangyou.citywalk.entity.Report;
import com.xiangyou.citywalk.mapper.ReportMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ReportMapper reportMapper;

    public Report create(Long reporterId, Map<String, Object> body) {
        String targetType = str(body.get("targetType"));
        Long targetId = longVal(body.get("targetId"));
        String reason = str(body.get("reason"));
        if (targetType == null || targetId == null || reason == null) {
            throw new BizException("请选择举报对象并填写原因");
        }
        if (!java.util.List.of("POST", "TEAM", "USER", "COMMENT").contains(targetType)) {
            throw new BizException("不支持的举报类型");
        }
        Report report = new Report();
        report.setReporterId(reporterId);
        report.setTargetType(targetType);
        report.setTargetId(targetId);
        report.setReason(reason);
        report.setDetail(str(body.get("detail")));
        report.setStatus("PENDING");
        report.setCreatedAt(LocalDateTime.now());
        reportMapper.insert(report);
        return report;
    }

    public long countByTarget(String targetType, Long targetId) {
        return reportMapper.selectCount(new LambdaQueryWrapper<Report>()
                .eq(Report::getTargetType, targetType).eq(Report::getTargetId, targetId)
                .eq(Report::getStatus, "PENDING"));
    }

    private String str(Object v) { return v == null ? null : String.valueOf(v); }
    private Long longVal(Object v) { try { return Long.valueOf(String.valueOf(v)); } catch (Exception e) { return null; } }
}
