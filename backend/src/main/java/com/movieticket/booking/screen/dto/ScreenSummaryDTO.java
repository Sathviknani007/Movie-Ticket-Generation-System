package com.movieticket.booking.screen.dto;

public record ScreenSummaryDTO(
        Long screenId,
        String name,
        Integer totalSeats
) {
}
