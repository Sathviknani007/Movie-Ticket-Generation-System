package com.movieticket.booking.movie.dto;

import java.util.List;

public record MoviePageDTO(
        int page,
        int totalPages,
        int totalResults,
        List<MovieSummaryDTO> movies
) {
}
