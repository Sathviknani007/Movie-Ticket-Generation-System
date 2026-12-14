package com.movieticket.booking.movie.dto;

import java.util.List;

public record MovieDetailDTO(
        Long movieId,
        String title,
        String tagline,
        String overview,
        String posterUrl,
        String backdropUrl,
        String releaseDate,
        String language,
        List<String> spokenLanguages,
        Double rating,
        Integer voteCount,
        Integer runtimeMinutes,
        String status,
        List<String> genres
) {
}
