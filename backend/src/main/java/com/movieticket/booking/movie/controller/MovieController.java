package com.movieticket.booking.movie.controller;

import com.movieticket.booking.common.response.ApiResponse;
import com.movieticket.booking.movie.dto.MovieDetailDTO;
import com.movieticket.booking.movie.dto.MoviePageDTO;
import com.movieticket.booking.movie.service.MovieService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/movies")
@Validated
@Tag(name = "Movies", description = "TMDB-backed movie browsing, search, and details endpoints")
public class MovieController {

    private final MovieService movieService;

    public MovieController(MovieService movieService) {
        this.movieService = movieService;
    }

    @GetMapping
    @Operation(summary = "List movies (defaults to popular)")
    public ResponseEntity<ApiResponse<MoviePageDTO>> listMovies(
            @RequestParam(defaultValue = "1") @Min(1) int page
    ) {
        return ResponseEntity.ok(ApiResponse.ok(movieService.getPopularMovies(page)));
    }

    @GetMapping("/popular")
    @Operation(summary = "Get popular movies from TMDB")
    public ResponseEntity<ApiResponse<MoviePageDTO>> getPopularMovies(
            @RequestParam(defaultValue = "1") @Min(1) int page
    ) {
        return ResponseEntity.ok(ApiResponse.ok(movieService.getPopularMovies(page)));
    }

    @GetMapping("/trending")
    @Operation(summary = "Get trending movies from TMDB")
    public ResponseEntity<ApiResponse<MoviePageDTO>> getTrendingMovies(
            @RequestParam(defaultValue = "1") @Min(1) int page
    ) {
        return ResponseEntity.ok(ApiResponse.ok(movieService.getTrendingMovies(page)));
    }

    @GetMapping("/search")
    @Operation(summary = "Search movies by title")
    public ResponseEntity<ApiResponse<MoviePageDTO>> searchMovies(
            @RequestParam @NotBlank(message = "Search query must not be blank") String query,
            @RequestParam(defaultValue = "1") @Min(1) int page
    ) {
        return ResponseEntity.ok(ApiResponse.ok(movieService.searchMovies(query, page)));
    }

    @GetMapping("/{movieId}")
    @Operation(summary = "Get detailed movie information")
    public ResponseEntity<ApiResponse<MovieDetailDTO>> getMovieDetails(@PathVariable Long movieId) {
        return ResponseEntity.ok(ApiResponse.ok(movieService.getMovieDetails(movieId)));
    }
}
