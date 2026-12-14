package com.movieticket.booking.booking.controller;

import com.movieticket.booking.booking.dto.BookingResponseDTO;
import com.movieticket.booking.booking.dto.CancelBookingRequestDTO;
import com.movieticket.booking.booking.dto.CreateBookingRequestDTO;
import com.movieticket.booking.booking.service.BookingService;
import com.movieticket.booking.common.response.ApiResponse;
import com.movieticket.booking.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/bookings")
@Tag(name = "Bookings", description = "Seat reservation, booking summary, history, and cancellation endpoints")
@SecurityRequirement(name = "cookieAuth")
public class BookingController {

    private final BookingService bookingService;

    public BookingController(BookingService bookingService) {
        this.bookingService = bookingService;
    }

    @PostMapping
    @Operation(summary = "Create a pending booking and reserve selected seats")
    public ResponseEntity<ApiResponse<BookingResponseDTO>> createBooking(
            @Valid @RequestBody CreateBookingRequestDTO request
    ) {
        BookingResponseDTO booking = bookingService.createBooking(SecurityUtils.getCurrentCustomerId(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Seats reserved. Complete payment before expiry.", booking));
    }

    @GetMapping("/my")
    @Operation(summary = "Get booking history for the authenticated customer")
    public ResponseEntity<ApiResponse<List<BookingResponseDTO>>> getMyBookings() {
        return ResponseEntity.ok(ApiResponse.ok(bookingService.getMyBookings(SecurityUtils.getCurrentCustomerId())));
    }

    @GetMapping("/{bookingId}")
    @Operation(summary = "Get details of a specific booking")
    public ResponseEntity<ApiResponse<BookingResponseDTO>> getBooking(@PathVariable Long bookingId) {
        return ResponseEntity.ok(ApiResponse.ok(bookingService.getBooking(SecurityUtils.getCurrentCustomerId(), bookingId)));
    }

    @PostMapping("/{bookingId}/cancel")
    @Operation(summary = "Cancel an eligible booking")
    public ResponseEntity<ApiResponse<BookingResponseDTO>> cancelBooking(
            @PathVariable Long bookingId,
            @Valid @RequestBody(required = false) CancelBookingRequestDTO request
    ) {
        String reason = request != null ? request.reason() : null;
        BookingResponseDTO cancelled = bookingService.cancelBooking(SecurityUtils.getCurrentCustomerId(), bookingId, reason);
        return ResponseEntity.ok(ApiResponse.ok("Booking cancelled", cancelled));
    }
}
