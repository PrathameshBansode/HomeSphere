package com.homesphere.backend.service;

import com.homesphere.backend.dto.BookingDtos.*;
import com.homesphere.backend.model.*;
import com.homesphere.backend.repository.BookingRepository;
import com.homesphere.backend.repository.HomeServiceRepository;
import com.homesphere.backend.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class BookingService {

    private final BookingRepository bookingRepository;
    private final HomeServiceRepository homeServiceRepository;
    private final UserRepository userRepository;

    public BookingService(
            BookingRepository bookingRepository,
            HomeServiceRepository homeServiceRepository,
            UserRepository userRepository
    ) {
        this.bookingRepository = bookingRepository;
        this.homeServiceRepository = homeServiceRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public BookingResponse createBooking(String userEmail, CreateBookingRequest request) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        HomeService service = homeServiceRepository.findById(request.serviceId())
                .orElseThrow(() -> new IllegalArgumentException("Selected service does not exist"));

        boolean slotTaken = bookingRepository.existsByHomeServiceAndBookingDateAndTimeSlotAndStatusNot(
                service,
                request.bookingDate(),
                request.timeSlot(),
                BookingStatus.CANCELLED
        );

        if (slotTaken) {
            throw new IllegalStateException("This time slot is already booked. Please choose another slot.");
        }

        Booking booking = new Booking();
        booking.setUser(user);
        booking.setHomeService(service);
        booking.setBookingDate(request.bookingDate());
        booking.setTimeSlot(request.timeSlot());
        booking.setAddress(request.address());
        booking.setCity(request.city());
        booking.setTotalAmount(service.getPrice());
        booking.setStatus(BookingStatus.CONFIRMED);

        return BookingResponse.from(bookingRepository.save(booking));
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> getUserBookings(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));

        return bookingRepository.findByUserWithService(user).stream()
                .map(BookingResponse::from)
                .toList();
    }

    @Transactional
    public BookingResponse cancelBooking(String userEmail, Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Booking not found"));

        if (!booking.getUser().getEmail().equals(userEmail)) {
            throw new AccessDeniedException("You cannot cancel someone else's booking");
        }

        booking.setStatus(BookingStatus.CANCELLED);
        return BookingResponse.from(bookingRepository.save(booking));
    }
}