package com.movieticket.booking.tmdb.dto;

import java.util.List;

public record TmdbGenreListResponseDTO(List<TmdbMovieDTO.TmdbGenreDTO> genres) {
}
