package com.movieticket.booking.notification.event;

public record PaymentFailedEvent(Long bookingId, String reason) {
}
