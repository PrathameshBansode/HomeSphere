package com.homesphere.backend.dto;

import java.util.List;

public record ChatRequest(
        String message,
        List<ChatTurn> history
) {
    public record ChatTurn(String role, String text) {}
}