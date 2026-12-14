package com.movieticket.booking.ticket.repository;

import com.movieticket.booking.ticket.entity.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface TicketRepository extends JpaRepository<Ticket, Long> {

    Optional<Ticket> findByBookingId(Long bookingId);

    @Query("""
            SELECT t FROM Ticket t
            JOIN FETCH t.booking b
            JOIN FETCH b.show sh
            JOIN FETCH sh.screen sc
            JOIN FETCH sc.theatre th
            JOIN FETCH t.customer c
            WHERE t.id = :id
            """)
    Optional<Ticket> findDetailedById(@Param("id") Long id);

    @Query("""
            SELECT t FROM Ticket t
            JOIN FETCH t.booking b
            JOIN FETCH b.show sh
            JOIN FETCH sh.screen sc
            JOIN FETCH sc.theatre th
            JOIN FETCH t.customer c
            WHERE t.verificationToken = :token
            """)
    Optional<Ticket> findDetailedByVerificationToken(@Param("token") String token);
}
