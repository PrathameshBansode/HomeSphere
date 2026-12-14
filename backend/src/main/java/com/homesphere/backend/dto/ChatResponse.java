package com.homesphere.backend.dto;

import java.math.BigDecimal;

public record ChatResponse(
        String reply,
        RecommendedService recommendedService
) {
    public record RecommendedService(
            Long id,
            String title,
            String category,
            BigDecimal price,
            Double rating,
            String icon,
            String shortDesc
    ) {}
}