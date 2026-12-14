package com.movieticket.booking.show.repository;

import com.movieticket.booking.show.entity.Show;
import com.movieticket.booking.show.entity.ShowStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;

public interface ShowRepository extends JpaRepository<Show, Long> {

    @Query("""
            SELECT s FROM Show s
            JOIN FETCH s.screen sc
            JOIN FETCH sc.theatre t
            WHERE s.status = :status
              AND s.showTime >= :fromTime
              AND (:tmdbMovieId IS NULL OR s.tmdbMovieId = :tmdbMovieId)
              AND (:theatreId IS NULL OR t.id = :theatreId)
            ORDER BY s.showTime ASC
            """)
    List<Show> findUpcomingShows(
            @Param("status") ShowStatus status,
            @Param("fromTime") OffsetDateTime fromTime,
            @Param("tmdbMovieId") Long tmdbMovieId,
            @Param("theatreId") Long theatreId
    );

    @Query("""
            SELECT s FROM Show s
            JOIN FETCH s.screen sc
            JOIN FETCH sc.theatre t
            WHERE s.status = :status
              AND s.showTime >= :fromTime
              AND (:tmdbMovieId IS NULL OR s.tmdbMovieId = :tmdbMovieId)
              AND (:theatreId IS NULL OR t.id = :theatreId)
              AND LOWER(t.city) = LOWER(:city)
            ORDER BY s.showTime ASC
            """)
    List<Show> findUpcomingShowsByCity(
            @Param("status") ShowStatus status,
            @Param("fromTime") OffsetDateTime fromTime,
            @Param("tmdbMovieId") Long tmdbMovieId,
            @Param("theatreId") Long theatreId,
            @Param("city") String city
    );
}
