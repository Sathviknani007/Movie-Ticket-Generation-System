package com.movieticket.booking.payment.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Schema(description = "Detailed payment verification response")
public record PaymentDetailsResponseDTO(
        @Schema(example = "10") Long paymentId,
        @Schema(example = "1") Long bookingId,
        @Schema(example = "MOCK-TXN-8F14E45FCEEA") String transactionReference,
        @Schema(example = "500.00") BigDecimal amount,
        @Schema(example = "INR") String currency,
        @Schema(example = "SUCCESS") String status,
        @Schema(example = "MOCK_UPI") String paymentMethod,
        @Schema(example = "NONE") String refundStatus,
        String failureReason,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
}
