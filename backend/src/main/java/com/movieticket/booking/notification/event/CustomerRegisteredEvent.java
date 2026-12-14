package com.movieticket.booking.notification.event;

public record CustomerRegisteredEvent(Long customerId, String name, String email) {
}
