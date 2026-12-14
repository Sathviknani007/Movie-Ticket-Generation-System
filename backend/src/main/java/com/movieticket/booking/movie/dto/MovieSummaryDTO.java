package com.movieticket.booking.movie.dto;

import java.util.List;

public record MovieSummaryDTO(
        Long movieId,
        String title,
        String overview,
        String posterUrl,
        String backdropUrl,
        String releaseDate,
        String language,
        Double rating,
        Integer voteCount,
        List<String> genres
) {
}
