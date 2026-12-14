package com.movieticket.booking.booking.dto;

import jakarta.validation.constraints.Size;

public record CancelBookingRequestDTO(
        @Size(max = 300, message = "Cancellation reason must not exceed 300 characters")
        String reason
) {
}
