package com.movieticket.booking.payment.repository;

import com.movieticket.booking.payment.entity.Payment;
import com.movieticket.booking.payment.entity.PaymentStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Payment p WHERE p.id = :id")
    Optional<Payment> findByIdForUpdate(@Param("id") Long id);

    Optional<Payment> findByTransactionReference(String transactionReference);

    Optional<Payment> findTopByBookingIdOrderByCreatedAtDesc(Long bookingId);

    List<Payment> findByBookingIdAndStatusIn(Long bookingId, List<PaymentStatus> statuses);
}
