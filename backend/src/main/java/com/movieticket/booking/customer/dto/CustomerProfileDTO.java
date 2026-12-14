package com.movieticket.booking.customer.dto;

import java.time.OffsetDateTime;

public record CustomerProfileDTO(
        Long customerId,
        String name,
        String email,
        String role,
        OffsetDateTime createdAt
) {
}
