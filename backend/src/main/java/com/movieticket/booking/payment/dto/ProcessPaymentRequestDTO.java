package com.movieticket.booking.payment.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Schema(description = "Request to simulate a mock payment outcome (SUCCESS or FAILED)")
public record ProcessPaymentRequestDTO(
        @Schema(description = "Simulated payment outcome", example = "SUCCESS", allowableValues = {"SUCCESS", "FAILED"})
        @NotNull(message = "Payment outcome is required (SUCCESS or FAILED)")
        MockPaymentOutcome outcome,

        @Schema(description = "Optional mock payment method", example = "MOCK_UPI")
        @Size(max = 40, message = "Payment method must not exceed 40 characters")
        String paymentMethod,

        @Schema(description = "Optional failure reason when outcome is FAILED", example = "Insufficient mock balance")
        @Size(max = 300, message = "Failure reason must not exceed 300 characters")
        String failureReason
) {
}
