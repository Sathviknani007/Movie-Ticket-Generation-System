package com.movieticket.booking.tmdb.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public record TmdbMovieDTO(
        Long id,
        String title,
        String overview,
        @JsonProperty("poster_path") String posterPath,
        @JsonProperty("backdrop_path") String backdropPath,
        @JsonProperty("release_date") String releaseDate,
        @JsonProperty("original_language") String originalLanguage,
        @JsonProperty("vote_average") Double voteAverage,
        @JsonProperty("vote_count") Integer voteCount,
        Integer runtime,
        String tagline,
        String status,
        @JsonProperty("genre_ids") List<Integer> genreIds,
        List<TmdbGenreDTO> genres,
        @JsonProperty("spoken_languages") List<TmdbSpokenLanguageDTO> spokenLanguages
) {
    public record TmdbGenreDTO(Integer id, String name) {}
    public record TmdbSpokenLanguageDTO(@JsonProperty("english_name") String englishName, String name) {}
}
