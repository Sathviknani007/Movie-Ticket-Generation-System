package com.movieticket.booking.common.exception;

import org.springframework.http.HttpStatus;

public class PaymentVerificationException extends AppException {
    public PaymentVerificationException(String message) {
        super(HttpStatus.BAD_REQUEST, "PAYMENT_VERIFICATION_FAILED", message);
    }
}
