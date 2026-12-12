package com.homesphere.backend.repository;

import com.homesphere.backend.model.Booking;
import com.homesphere.backend.model.BookingStatus;
import com.homesphere.backend.model.HomeService;
import com.homesphere.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("SELECT b FROM Booking b JOIN FETCH b.homeService WHERE b.user = :user ORDER BY b.createdAt DESC")
    List<Booking> findByUserWithService(@Param("user") User user);

    boolean existsByHomeServiceAndBookingDateAndTimeSlotAndStatusNot(
            HomeService homeService,
            LocalDate bookingDate,
            String timeSlot,
            BookingStatus status
    );
}