package com.movieticket.booking.tmdb.client;

import com.movieticket.booking.common.exception.ExternalServiceException;
import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.config.AppProperties;
import com.movieticket.booking.tmdb.dto.TmdbGenreListResponseDTO;
import com.movieticket.booking.tmdb.dto.TmdbMovieDTO;
import com.movieticket.booking.tmdb.dto.TmdbSearchResponseDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

@Component
public class TmdbClient {

    private static final Logger log = LoggerFactory.getLogger(TmdbClient.class);

    private final RestClient restClient;
    private final AppProperties appProperties;

    public TmdbClient(AppProperties appProperties) {
        this.appProperties = appProperties;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(appProperties.getTmdb().getConnectTimeoutMs());
        factory.setReadTimeout(appProperties.getTmdb().getReadTimeoutMs());

        this.restClient = RestClient.builder()
                .baseUrl(appProperties.getTmdb().getBaseUrl())
                .requestFactory(factory)
                .build();
    }

    public TmdbSearchResponseDTO getPopularMovies(int page) {
        return get("/movie/popular", page, null, TmdbSearchResponseDTO.class);
    }

    public TmdbSearchResponseDTO getTrendingMovies(int page) {
        return get("/trending/movie/week", page, null, TmdbSearchResponseDTO.class);
    }

    public TmdbSearchResponseDTO searchMovies(String query, int page) {
        return get("/search/movie", page, query, TmdbSearchResponseDTO.class);
    }

    public TmdbMovieDTO getMovieDetails(Long movieId) {
        return get("/movie/" + movieId, null, null, TmdbMovieDTO.class);
    }

    public TmdbGenreListResponseDTO getGenres() {
        return get("/genre/movie/list", null, null, TmdbGenreListResponseDTO.class);
    }

    private <T> T get(String path, Integer page, String query, Class<T> responseType) {
        String accessToken = appProperties.getTmdb().getAccessToken();
        String apiKey = appProperties.getTmdb().getApiKey();

        if (!StringUtils.hasText(accessToken) && !StringUtils.hasText(apiKey)) {
            throw new ExternalServiceException("TMDB_NOT_CONFIGURED",
                    "TMDB API credentials are not configured on the server");
        }

        UriComponentsBuilder uriBuilder = UriComponentsBuilder.fromPath(path);
        if (page != null) {
            uriBuilder.queryParam("page", page);
        }
        if (StringUtils.hasText(query)) {
            uriBuilder.queryParam("query", query);
        }
        if (!StringUtils.hasText(accessToken) && StringUtils.hasText(apiKey)) {
            uriBuilder.queryParam("api_key", apiKey);
        }

        RestClient.RequestHeadersSpec<?> spec = restClient.get()
                .uri(uriBuilder.build().toUriString());

        if (StringUtils.hasText(accessToken)) {
            spec = spec.header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken);
        }

        try {
            T body = spec.retrieve().body(responseType);
            if (body == null) {
                throw new ExternalServiceException("TMDB_EMPTY_RESPONSE", "Empty response received from TMDB");
            }
            return body;
        } catch (HttpClientErrorException ex) {
            if (ex.getStatusCode() == HttpStatus.NOT_FOUND) {
                throw new ResourceNotFoundException("Movie not found in TMDB");
            }
            if (ex.getStatusCode() == HttpStatus.TOO_MANY_REQUESTS) {
                log.warn("TMDB rate limit exceeded");
                throw new ExternalServiceException("TMDB_RATE_LIMITED",
                        "Movie catalog is temporarily rate-limited. Please try again shortly.");
            }
            log.error("TMDB client error: status={}", ex.getStatusCode());
            throw new ExternalServiceException("TMDB_API_ERROR",
                    "Failed to fetch movie data from TMDB", ex);
        } catch (ResourceAccessException ex) {
            log.error("TMDB timeout/connectivity error: {}", ex.getMessage());
            throw new ExternalServiceException("TMDB_TIMEOUT",
                    "Movie catalog service timed out. Please try again.", ex);
        } catch (RestClientException ex) {
            log.error("TMDB unexpected error: {}", ex.getMessage());
            throw new ExternalServiceException("TMDB_API_ERROR",
                    "Failed to communicate with movie catalog service", ex);
        }
    }
}
