package com.movieticket.booking.payment.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;

@Schema(description = "Result of processing a mock payment")
public record ProcessPaymentResponseDTO(
        @Schema(example = "10") Long paymentId,
        @Schema(example = "1") Long bookingId,
        @Schema(example = "BK-A1B2C3D4E5") String bookingReference,
        @Schema(example = "MOCK-TXN-8F14E45FCEEA") String transactionReference,
        @Schema(example = "500.00") BigDecimal amount,
        @Schema(example = "INR") String currency,
        @Schema(example = "SUCCESS") String paymentStatus,
        @Schema(example = "CONFIRMED") String bookingStatus,
        @Schema(example = "5") Long ticketId,
        @Schema(example = "TKT-9F8E7D6C5B") String ticketCode,
        @Schema(example = "Mock payment succeeded and booking confirmed") String message
) {
}
