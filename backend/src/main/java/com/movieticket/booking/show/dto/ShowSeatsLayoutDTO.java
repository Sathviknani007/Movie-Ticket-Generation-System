package com.movieticket.booking.show.dto;

import java.time.OffsetDateTime;
import java.util.List;

public record ShowSeatsLayoutDTO(
        Long showId,
        String movieTitle,
        String theatreName,
        String screenName,
        OffsetDateTime showTime,
        List<ShowSeatDTO> seats
) {
}
