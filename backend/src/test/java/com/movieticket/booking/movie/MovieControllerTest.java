package com.movieticket.booking.movie;

import com.movieticket.booking.common.exception.ExternalServiceException;
import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.tmdb.client.TmdbClient;
import com.movieticket.booking.tmdb.dto.TmdbGenreListResponseDTO;
import com.movieticket.booking.tmdb.dto.TmdbMovieDTO;
import com.movieticket.booking.tmdb.dto.TmdbSearchResponseDTO;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MovieControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TmdbClient tmdbClient;

    @Test
    void getPopularMovies_success() throws Exception {
        TmdbMovieDTO movie = new TmdbMovieDTO(
                27205L, "Inception", "Dream heist", "/poster.jpg", "/backdrop.jpg",
                "2010-07-16", "en", 8.4, 35000, 148, "Your mind is the scene of the crime",
                "Released", List.of(28, 878), null, null
        );
        when(tmdbClient.getPopularMovies(1)).thenReturn(new TmdbSearchResponseDTO(1, 10, 200, List.of(movie)));
        when(tmdbClient.getGenres()).thenReturn(new TmdbGenreListResponseDTO(List.of(
                new TmdbMovieDTO.TmdbGenreDTO(28, "Action"),
                new TmdbMovieDTO.TmdbGenreDTO(878, "Science Fiction")
        )));

        mockMvc.perform(get("/api/v1/movies/popular"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.movies[0].movieId").value(27205))
                .andExpect(jsonPath("$.data.movies[0].title").value("Inception"))
                .andExpect(jsonPath("$.data.movies[0].posterUrl").value("https://image.tmdb.org/t/p/w500/poster.jpg"))
                .andExpect(jsonPath("$.data.movies[0].genres[0]").value("Action"));
    }

    @Test
    void searchMovies_success() throws Exception {
        TmdbMovieDTO movie = new TmdbMovieDTO(
                157336L, "Interstellar", "Space exploration", "/inter.jpg", "/inter_bg.jpg",
                "2014-11-07", "en", 8.4, 34000, 169, null, "Released", List.of(12), null, null
        );
        when(tmdbClient.searchMovies("Interstellar", 1))
                .thenReturn(new TmdbSearchResponseDTO(1, 1, 1, List.of(movie)));
        when(tmdbClient.getGenres()).thenReturn(new TmdbGenreListResponseDTO(List.of(
                new TmdbMovieDTO.TmdbGenreDTO(12, "Adventure")
        )));

        mockMvc.perform(get("/api/v1/movies/search").param("query", "Interstellar"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.movies[0].title").value("Interstellar"));
    }

    @Test
    void getMovieDetails_notFound_returns404() throws Exception {
        when(tmdbClient.getMovieDetails(9999999L))
                .thenThrow(new ResourceNotFoundException("Movie not found in TMDB"));

        mockMvc.perform(get("/api/v1/movies/9999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.errorCode").value("RESOURCE_NOT_FOUND"));
    }

    @Test
    void getTrendingMovies_externalTimeout_returns502() throws Exception {
        when(tmdbClient.getTrendingMovies(1))
                .thenThrow(new ExternalServiceException("TMDB_TIMEOUT", "Movie catalog service timed out. Please try again."));

        mockMvc.perform(get("/api/v1/movies/trending"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.errorCode").value("TMDB_TIMEOUT"));
    }
}
