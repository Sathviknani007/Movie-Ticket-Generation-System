package com.movieticket.booking.booking.repository;

import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.booking.entity.BookingStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

public interface BookingRepository extends JpaRepository<Booking, Long> {

    @Query("""
            SELECT DISTINCT b FROM Booking b
            JOIN FETCH b.show sh
            JOIN FETCH sh.screen sc
            JOIN FETCH sc.theatre t
            JOIN FETCH b.customer c
            LEFT JOIN FETCH b.seats
            WHERE b.id = :id
            """)
    Optional<Booking> findDetailedById(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Booking b WHERE b.id = :id")
    Optional<Booking> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT DISTINCT b FROM Booking b
            JOIN FETCH b.show sh
            JOIN FETCH sh.screen sc
            JOIN FETCH sc.theatre t
            LEFT JOIN FETCH b.seats
            WHERE b.customer.id = :customerId
            ORDER BY b.createdAt DESC
            """)
    List<Booking> findByCustomerIdOrderByCreatedAtDesc(@Param("customerId") Long customerId);

    List<Booking> findByStatusAndExpiresAtBefore(BookingStatus status, OffsetDateTime now);
}
