package com.movieticket.booking.theatre.dto;

public record TheatreSummaryDTO(
        Long theatreId,
        String name,
        String city,
        String address
) {
}
