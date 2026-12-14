package com.movieticket.booking.show.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record ShowSummaryDTO(
        Long showId,
        Long tmdbMovieId,
        String movieTitle,
        String posterUrl,
        String language,
        OffsetDateTime showTime,
        OffsetDateTime endTime,
        BigDecimal basePrice,
        String status,
        Long theatreId,
        String theatreName,
        String city,
        Long screenId,
        String screenName,
        long availableSeats
) {
}
