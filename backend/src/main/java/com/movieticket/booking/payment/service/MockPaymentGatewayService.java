package com.movieticket.booking.payment.service;

import com.movieticket.booking.payment.dto.MockPaymentOutcome;
import com.movieticket.booking.payment.entity.Payment;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

/**
 * Internal Mock Payment Gateway for development and hackathon demonstration.
 * Does NOT communicate with any external payment provider or process real financial transactions.
 */
@Service
public class MockPaymentGatewayService {

    private static final List<String> AVAILABLE_OPTIONS = List.of(
            "MOCK_CARD",
            "MOCK_UPI",
            "MOCK_NETBANKING"
    );

    public String generateTransactionReference() {
        return "MOCK-TXN-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
    }

    public List<String> getAvailablePaymentOptions() {
        return AVAILABLE_OPTIONS;
    }

    public MockGatewayResult processMockTransaction(
            Payment payment,
            MockPaymentOutcome outcome,
            String paymentMethod,
            String failureReason
    ) {
        String resolvedMethod = (paymentMethod != null && !paymentMethod.isBlank())
                ? paymentMethod.trim().toUpperCase()
                : "MOCK_CARD";

        if (outcome == MockPaymentOutcome.SUCCESS) {
            return new MockGatewayResult(true, payment.getTransactionReference(), resolvedMethod, null);
        }

        String resolvedReason = (failureReason != null && !failureReason.isBlank())
                ? failureReason.trim()
                : "Simulated payment failure";
        return new MockGatewayResult(false, payment.getTransactionReference(), resolvedMethod, resolvedReason);
    }

    public MockRefundResult processMockRefund(Payment payment, String reason) {
        String refundRef = "MOCK-REF-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
        return new MockRefundResult(true, refundRef);
    }

    public record MockGatewayResult(
            boolean success,
            String transactionReference,
            String paymentMethod,
            String failureReason
    ) {}

    public record MockRefundResult(
            boolean success,
            String refundReference
    ) {}
}
