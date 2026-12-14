package com.movieticket.booking.movie.service;

import com.movieticket.booking.config.AppProperties;
import com.movieticket.booking.movie.dto.MovieDetailDTO;
import com.movieticket.booking.movie.dto.MoviePageDTO;
import com.movieticket.booking.movie.dto.MovieSummaryDTO;
import com.movieticket.booking.tmdb.client.TmdbClient;
import com.movieticket.booking.tmdb.dto.TmdbGenreListResponseDTO;
import com.movieticket.booking.tmdb.dto.TmdbMovieDTO;
import com.movieticket.booking.tmdb.dto.TmdbSearchResponseDTO;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class MovieService {

    private final TmdbClient tmdbClient;
    private final AppProperties appProperties;

    public MovieService(TmdbClient tmdbClient, AppProperties appProperties) {
        this.tmdbClient = tmdbClient;
        this.appProperties = appProperties;
    }

    @Cacheable(value = "tmdbPopular", key = "#page")
    public MoviePageDTO getPopularMovies(int page) {
        TmdbSearchResponseDTO response = tmdbClient.getPopularMovies(page);
        return toMoviePage(response);
    }

    @Cacheable(value = "tmdbTrending", key = "#page")
    public MoviePageDTO getTrendingMovies(int page) {
        TmdbSearchResponseDTO response = tmdbClient.getTrendingMovies(page);
        return toMoviePage(response);
    }

    @Cacheable(value = "tmdbSearch", key = "#query.trim().toLowerCase() + '_' + #page")
    public MoviePageDTO searchMovies(String query, int page) {
        TmdbSearchResponseDTO response = tmdbClient.searchMovies(query.trim(), page);
        return toMoviePage(response);
    }

    @Cacheable(value = "tmdbDetails", key = "#movieId")
    public MovieDetailDTO getMovieDetails(Long movieId) {
        TmdbMovieDTO movie = tmdbClient.getMovieDetails(movieId);
        List<String> genres = movie.genres() == null ? List.of() :
                movie.genres().stream().map(TmdbMovieDTO.TmdbGenreDTO::name).toList();
        List<String> spokenLanguages = movie.spokenLanguages() == null ? List.of() :
                movie.spokenLanguages().stream()
                        .map(lang -> StringUtils.hasText(lang.englishName()) ? lang.englishName() : lang.name())
                        .toList();

        return new MovieDetailDTO(
                movie.id(),
                movie.title(),
                movie.tagline(),
                movie.overview(),
                buildImageUrl("w500", movie.posterPath()),
                buildImageUrl("w1280", movie.backdropPath()),
                movie.releaseDate(),
                movie.originalLanguage(),
                spokenLanguages,
                movie.voteAverage(),
                movie.voteCount(),
                movie.runtime(),
                movie.status(),
                genres
        );
    }

    private MoviePageDTO toMoviePage(TmdbSearchResponseDTO response) {
        Map<Integer, String> genreMap = loadGenreMap();
        List<MovieSummaryDTO> movies = response.results() == null ? List.of() :
                response.results().stream()
                        .map(m -> toSummary(m, genreMap))
                        .toList();

        return new MoviePageDTO(
                response.page(),
                response.totalPages(),
                response.totalResults(),
                movies
        );
    }

    private Map<Integer, String> loadGenreMap() {
        try {
            TmdbGenreListResponseDTO genreList = tmdbClient.getGenres();
            if (genreList == null || genreList.genres() == null) {
                return Collections.emptyMap();
            }
            return genreList.genres().stream()
                    .collect(Collectors.toMap(
                            TmdbMovieDTO.TmdbGenreDTO::id,
                            TmdbMovieDTO.TmdbGenreDTO::name,
                            (a, b) -> a
                    ));
        } catch (Exception ex) {
            return Collections.emptyMap();
        }
    }

    private MovieSummaryDTO toSummary(TmdbMovieDTO movie, Map<Integer, String> genreMap) {
        List<String> genres = movie.genreIds() == null ? List.of() :
                movie.genreIds().stream()
                        .map(id -> genreMap.getOrDefault(id, "Other"))
                        .toList();

        return new MovieSummaryDTO(
                movie.id(),
                movie.title(),
                movie.overview(),
                buildImageUrl("w500", movie.posterPath()),
                buildImageUrl("w1280", movie.backdropPath()),
                movie.releaseDate(),
                movie.originalLanguage(),
                movie.voteAverage(),
                movie.voteCount(),
                genres
        );
    }

    private String buildImageUrl(String size, String path) {
        if (!StringUtils.hasText(path)) {
            return null;
        }
        return appProperties.getTmdb().getImageBaseUrl() + "/" + size + path;
    }
}
