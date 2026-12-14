package com.movieticket.booking.notification.repository;

import com.movieticket.booking.notification.entity.NotificationLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NotificationLogRepository extends JpaRepository<NotificationLog, Long> {
    List<NotificationLog> findByBookingIdOrderByCreatedAtDesc(Long bookingId);
}
