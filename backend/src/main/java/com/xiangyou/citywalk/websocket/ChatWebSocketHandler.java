package com.xiangyou.citywalk.websocket;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.xiangyou.citywalk.entity.AppUser;
import com.xiangyou.citywalk.entity.ChatMessage;
import com.xiangyou.citywalk.entity.TeamMember;
import com.xiangyou.citywalk.mapper.AppUserMapper;
import com.xiangyou.citywalk.security.JwtUtil;
import com.xiangyou.citywalk.service.TeamService;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.CloseStatus;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArraySet;

@Slf4j
@Component
@RequiredArgsConstructor
public class ChatWebSocketHandler extends TextWebSocketHandler {

    private final JwtUtil jwtUtil;
    private final TeamService teamService;
    private final AppUserMapper userMapper;
    private final ObjectMapper objectMapper;

    private final Map<Long, Set<WebSocketSession>> rooms = new ConcurrentHashMap<>();

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        Map<String, String> query = queryParams(session.getUri());
        String token = query.get("token");
        String teamIdStr = query.get("teamId");
        if (token == null || teamIdStr == null) {
            session.close(CloseStatus.NOT_ACCEPTABLE.withReason("missing token or teamId"));
            return;
        }
        try {
            Claims claims = jwtUtil.parse(token);
            Long userId = Long.valueOf(String.valueOf(claims.get("uid")));
            Long teamId = Long.valueOf(teamIdStr);
            TeamMember member = teamService.member(teamId, userId);
            if (member == null || !"APPROVED".equals(member.getStatus())) {
                session.close(CloseStatus.POLICY_VIOLATION.withReason("not a team member"));
                return;
            }
            AppUser user = userMapper.selectById(userId);
            session.getAttributes().put("userId", userId);
            session.getAttributes().put("teamId", teamId);
            session.getAttributes().put("nickname", user == null ? "队员" : user.getNickname());
            rooms.computeIfAbsent(teamId, k -> new CopyOnWriteArraySet<>()).add(session);
            Map<String, Object> online = new HashMap<>();
            online.put("type", "SYSTEM");
            online.put("content", (user == null ? "队员" : user.getNickname()) + " 加入了群聊");
            broadcast(teamId, online);
        } catch (Exception e) {
            session.close(CloseStatus.NOT_ACCEPTABLE.withReason("invalid token"));
        }
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        Long teamId = (Long) session.getAttributes().get("teamId");
        Long userId = (Long) session.getAttributes().get("userId");
        if (teamId == null || userId == null) return;
        Map<?, ?> body;
        try {
            body = objectMapper.readValue(message.getPayload(), Map.class);
        } catch (Exception e) {
            return;
        }
        String type = body.get("type") == null ? "TEXT" : String.valueOf(body.get("type"));
        String content = body.get("content") == null ? "" : String.valueOf(body.get("content"));
        if (content.isBlank() || content.length() > 2000) return;
        Integer durationMs = null;
        if (body.get("durationMs") != null) {
            try { durationMs = (int) Double.parseDouble(String.valueOf(body.get("durationMs"))); } catch (Exception ignored) {}
        }
        ChatMessage saved = teamService.sendMessage(teamId, userId, type, content, durationMs);
        Map<String, Object> out = new HashMap<>();
        out.put("id", saved.getId());
        out.put("type", saved.getType());
        out.put("content", saved.getContent());
        out.put("senderId", saved.getSenderId());
        out.put("senderName", saved.getSenderName());
        out.put("durationMs", saved.getDurationMs());
        out.put("createdAt", saved.getCreatedAt());
        broadcast(teamId, out);
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Long teamId = (Long) session.getAttributes().get("teamId");
        if (teamId != null) {
            Set<WebSocketSession> sessions = rooms.get(teamId);
            if (sessions != null) {
                sessions.remove(session);
                if (sessions.isEmpty()) rooms.remove(teamId);
            }
        }
    }

    private void broadcast(Long teamId, Map<String, Object> payload) {
        Set<WebSocketSession> sessions = rooms.get(teamId);
        if (sessions == null) return;
        try {
            String json = objectMapper.writeValueAsString(payload);
            for (WebSocketSession s : sessions) {
                if (s.isOpen()) {
                    synchronized (s) {
                        s.sendMessage(new TextMessage(json));
                    }
                }
            }
        } catch (Exception e) {
            log.warn("chat broadcast failed: {}", e.getMessage());
        }
    }

    private Map<String, String> queryParams(URI uri) {
        Map<String, String> map = new HashMap<>();
        if (uri == null || uri.getQuery() == null) return map;
        for (String pair : uri.getQuery().split("&")) {
            String[] kv = pair.split("=", 2);
            if (kv.length == 2) {
                map.put(kv[0], URLDecoder.decode(kv[1], StandardCharsets.UTF_8));
            }
        }
        return map;
    }
}
