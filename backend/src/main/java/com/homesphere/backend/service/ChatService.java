package com.homesphere.backend.service;

import com.homesphere.backend.dto.ChatRequest;
import com.homesphere.backend.dto.ChatResponse;
import com.homesphere.backend.model.HomeService;
import com.homesphere.backend.repository.HomeServiceRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class ChatService {

    private static final Logger log = LoggerFactory.getLogger(ChatService.class);

    private final HomeServiceRepository homeServiceRepository;
    private final ObjectMapper objectMapper;
    private final RestClient restClient;
    private final String apiKey;
    private final String model;

    private record GeminiApiResponse(List<Candidate> candidates) {}
    private record Candidate(Content content) {}
    private record Content(List<Part> parts) {}
    private record Part(String text) {}
    private record ChatContent(String role, List<Part> parts) {}
    private record GeminiStructuredReply(String reply, Long recommendedServiceId) {}

    public ChatService(
            HomeServiceRepository homeServiceRepository,
            ObjectMapper objectMapper,
            @Value("${app.gemini.api-key:}") String apiKey,
            @Value("${app.gemini.model:gemini-3.5-flash-lite}") String model
    ) {
        this.homeServiceRepository = homeServiceRepository;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey;
        this.model = model;

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(10));
        factory.setReadTimeout(Duration.ofSeconds(20));

        this.restClient = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com")
                .requestFactory(factory)
                .build();
    }

    public ChatResponse askAssistant(ChatRequest request) {
        if (request == null || request.message() == null || request.message().isBlank()) {
            return new ChatResponse("Please enter a question about HomeSphere services or bookings.", null);
        }

        List<HomeService> liveCatalog = homeServiceRepository.findAll();

        if (apiKey == null || apiKey.isBlank()) {
            return new ChatResponse(
                    "Our AI assistant is temporarily offline. You can browse all "
                            + liveCatalog.size()
                            + " available services on the Services page.",
                    null
            );
        }

        String systemPrompt = buildGroundedSystemPrompt(liveCatalog);
        List<ChatContent> contents = buildConversationContents(request);

        Map<String, Object> payload = Map.of(
                "systemInstruction", Map.of(
                        "parts", List.of(new Part(systemPrompt))
                ),
                "contents", contents,
                "generationConfig", Map.of(
                        "temperature", 0.3,
                        "responseMimeType", "application/json",
                        "responseSchema", Map.of(
                                "type", "OBJECT",
                                "properties", Map.of(
                                        "reply", Map.of("type", "STRING"),
                                        "recommendedServiceId", Map.of("type", "INTEGER")
                                ),
                                "required", List.of("reply", "recommendedServiceId")
                        )
                )
        );

        try {
            GeminiApiResponse apiResponse = restClient.post()
                    .uri("/v1beta/models/{model}:generateContent", model)
                    .header("x-goog-api-key", apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(GeminiApiResponse.class);

            if (apiResponse == null
                    || apiResponse.candidates() == null
                    || apiResponse.candidates().isEmpty()
                    || apiResponse.candidates().get(0).content() == null
                    || apiResponse.candidates().get(0).content().parts() == null
                    || apiResponse.candidates().get(0).content().parts().isEmpty()) {
                throw new IllegalStateException("Empty response from Gemini API");
            }

            String jsonText = apiResponse.candidates().get(0).content().parts().get(0).text();
            GeminiStructuredReply structured = objectMapper.readValue(jsonText, GeminiStructuredReply.class);

            String reply = (structured.reply() != null && !structured.reply().isBlank())
                    ? structured.reply()
                    : "How can I help you with HomeSphere today?";

            Long recommendedId = structured.recommendedServiceId();

            ChatResponse.RecommendedService matchedService = (recommendedId != null && recommendedId > 0)
                    ? liveCatalog.stream()
                    .filter(s -> recommendedId.equals(s.getId()))
                    .findFirst()
                    .map(s -> new ChatResponse.RecommendedService(
                            s.getId(),
                            s.getTitle(),
                            s.getCategory(),
                            s.getPrice(),
                            s.getRating(),
                            s.getIcon(),
                            s.getShortDesc()
                    ))
                    .orElse(null)
                    : null;

            return new ChatResponse(reply, matchedService);

        } catch (Exception ex) {
            log.error("Gemini assistant call failed: {}", ex.getMessage(), ex);
            return new ChatResponse(
                    "I'm having trouble reaching our assistant right now. Please try again in a moment or explore our Services page directly.",
                    null
            );
        }
    }

    private String buildGroundedSystemPrompt(List<HomeService> catalog) {
        String catalogText = catalog.stream()
                .map(s -> String.format(
                        "- ID: %d | Title: %s | Category: %s | Price: ₹%s | Rating: %s | Summary: %s",
                        s.getId(),
                        safeText(s.getTitle()),
                        safeText(s.getCategory()),
                        s.getPrice() != null ? s.getPrice().toPlainString() : "0",
                        s.getRating() != null ? s.getRating() : "N/A",
                        safeText(s.getShortDesc())
                ))
                .collect(Collectors.joining("\n"));

        return """
                You are the HomeSphere AI Concierge for an Indian home services booking platform.
                Answer concisely, warmly, and strictly using ONLY the live catalog and policies below.
                Never invent services, discounts, or prices not listed here. Always quote prices in ₹ (INR).

                LIVE SERVICE CATALOG:
                %s

                BOOKING POLICIES:
                - Supported cities: Pune, Mumbai, Delhi, Bengaluru, Hyderabad, Chennai, Kolkata.
                - Available time slots: 10:00 AM, 12:00 PM, 03:00 PM, 06:00 PM.
                - Payment options: UPI (GPay, PhonePe, Paytm), Credit/Debit Card, or Pay After Service.
                - Double-booking protection: A service slot already booked for a given date/time cannot be double-booked.
                - Cancellations: Customers can view or cancel active bookings anytime from their Profile page.

                OUTPUT RULES:
                - Keep replies to 2–3 crisp sentences.
                - If recommending one specific service from the catalog, set recommendedServiceId to its exact ID.
                - Otherwise set recommendedServiceId to 0.
                """.formatted(catalogText.isBlank() ? "(No services currently listed)" : catalogText);
    }

    private List<ChatContent> buildConversationContents(ChatRequest request) {
        List<ChatContent> contents = new ArrayList<>();

        if (request.history() != null) {
            int start = Math.max(0, request.history().size() - 6);
            for (ChatRequest.ChatTurn turn : request.history().subList(start, request.history().size())) {
                if (turn == null || turn.text() == null || turn.text().isBlank()) {
                    continue;
                }
                String geminiRole = "assistant".equalsIgnoreCase(turn.role()) ? "model" : "user";
                contents.add(new ChatContent(geminiRole, List.of(new Part(turn.text()))));
            }
        }

        contents.add(new ChatContent("user", List.of(new Part(request.message().trim()))));

        return contents;
    }

    private String safeText(String value) {
        return value != null ? value : "";
    }
}