package com.movieticket.booking.show.repository;

import com.movieticket.booking.show.entity.ShowSeat;
import com.movieticket.booking.show.entity.ShowSeatStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;

public interface ShowSeatRepository extends JpaRepository<ShowSeat, Long> {

    @Query("""
            SELECT ss FROM ShowSeat ss
            JOIN FETCH ss.seat s
            WHERE ss.show.id = :showId
            ORDER BY s.seatRow ASC, s.seatNumber ASC
            """)
    List<ShowSeat> findByShowIdWithSeat(@Param("showId") Long showId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT ss FROM ShowSeat ss
            JOIN FETCH ss.seat s
            WHERE ss.show.id = :showId
              AND ss.id IN :showSeatIds
            ORDER BY ss.id ASC
            """)
    List<ShowSeat> findAllByShowIdAndIdInForUpdate(
            @Param("showId") Long showId,
            @Param("showSeatIds") Collection<Long> showSeatIds
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT ss FROM ShowSeat ss WHERE ss.lockedByBookingId = :bookingId")
    List<ShowSeat> findByLockedByBookingIdForUpdate(@Param("bookingId") Long bookingId);

    long countByShowIdAndStatus(Long showId, ShowSeatStatus status);

    @Query("""
            SELECT ss FROM ShowSeat ss
            WHERE ss.status = :status
              AND ss.lockedUntil IS NOT NULL
              AND ss.lockedUntil < :now
            """)
    List<ShowSeat> findExpiredLockedSeats(
            @Param("status") ShowSeatStatus status,
            @Param("now") OffsetDateTime now
    );
}
