package com.movieticket.booking.payment.service;

public interface PaymentRefundPort {
    void initiateRefundForCancelledBooking(Long bookingId, String reason);
}
