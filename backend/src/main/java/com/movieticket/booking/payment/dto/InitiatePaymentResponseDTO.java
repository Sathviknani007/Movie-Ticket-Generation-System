package com.movieticket.booking.payment.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.util.List;

@Schema(description = "Mock payment initiation response containing transaction reference and available mock options")
public record InitiatePaymentResponseDTO(
        @Schema(example = "10") Long paymentId,
        @Schema(example = "1") Long bookingId,
        @Schema(example = "BK-A1B2C3D4E5") String bookingReference,
        @Schema(example = "MOCK-TXN-8F14E45FCEEA") String transactionReference,
        @Schema(example = "500.00") BigDecimal amount,
        @Schema(example = "INR") String currency,
        @Schema(example = "PENDING") String status,
        @Schema(example = "[\"MOCK_CARD\", \"MOCK_UPI\", \"MOCK_NETBANKING\"]") List<String> availablePaymentOptions,
        @Schema(example = "MOCK PAYMENT GATEWAY: For development and demonstration only. No real financial transactions are processed.") String notice
) {
}
