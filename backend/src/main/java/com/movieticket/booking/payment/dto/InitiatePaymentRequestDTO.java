package com.movieticket.booking.payment.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

@Schema(description = "Request to initiate a mock payment for a pending booking. Payable amount is always calculated server-side.")
public record InitiatePaymentRequestDTO(
        @Schema(description = "ID of the pending booking to pay for", example = "1")
        @NotNull(message = "Booking ID is required")
        Long bookingId
) {
}
