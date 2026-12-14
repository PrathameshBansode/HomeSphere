package com.homesphere.backend.controller;

import com.homesphere.backend.dto.ChatRequest;
import com.homesphere.backend.dto.ChatResponse;
import com.homesphere.backend.service.ChatRateLimiter;
import com.homesphere.backend.service.ChatService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;
    private final ChatRateLimiter rateLimiter;

    public ChatController(ChatService chatService, ChatRateLimiter rateLimiter) {
        this.chatService = chatService;
        this.rateLimiter = rateLimiter;
    }

    @PostMapping
    public ResponseEntity<ChatResponse> chat(
            @RequestBody ChatRequest request,
            HttpServletRequest httpRequest
    ) {
        String forwardedFor = httpRequest.getHeader("X-Forwarded-For");
        String clientIp = (forwardedFor != null && !forwardedFor.isBlank())
                ? forwardedFor.split(",")[0].trim()
                : httpRequest.getRemoteAddr();

        if (!rateLimiter.allowRequest(clientIp)) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body(new ChatResponse(
                            "You've reached the quick-chat limit (10 messages/min). Please wait a minute and try again.",
                            null
                    ));
        }

        return ResponseEntity.ok(chatService.askAssistant(request));
    }
}