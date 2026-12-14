package com.movieticket.booking.auth.dto;

public record AuthResponseDTO(
        Long customerId,
        String name,
        String email,
        String role
) {
}
