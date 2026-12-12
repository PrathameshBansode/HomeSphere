package com.homesphere.backend.dto;

import com.homesphere.backend.model.Booking;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

public class BookingDtos {

    public record CreateBookingRequest(
            @NotNull(message = "Service ID is required") Long serviceId,
            @NotNull(message = "Booking date is required") @FutureOrPresent(message = "Booking date cannot be in the past") LocalDate bookingDate,
            @NotBlank(message = "Time slot is required") String timeSlot,
            @NotBlank(message = "Address is required") String address,
            @NotBlank(message = "City is required") String city
    ) {}

    public record BookingResponse(
            Long id,
            Long serviceId,
            String serviceTitle,
            String serviceCategory,
            LocalDate bookingDate,
            String timeSlot,
            String address,
            String city,
            BigDecimal totalAmount,
            String status,
            Instant createdAt
    ) {
        public static BookingResponse from(Booking booking) {
            return new BookingResponse(
                    booking.getId(),
                    booking.getHomeService().getId(),
                    booking.getHomeService().getTitle(),
                    booking.getHomeService().getCategory(),
                    booking.getBookingDate(),
                    booking.getTimeSlot(),
                    booking.getAddress(),
                    booking.getCity(),
                    booking.getTotalAmount(),
                    booking.getStatus().name(),
                    booking.getCreatedAt()
            );
        }
    }
}