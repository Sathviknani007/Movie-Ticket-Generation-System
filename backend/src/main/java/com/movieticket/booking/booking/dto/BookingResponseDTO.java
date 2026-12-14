package com.movieticket.booking.booking.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record BookingResponseDTO(
        Long bookingId,
        String bookingReference,
        String status,
        BigDecimal totalAmount,
        String currency,
        OffsetDateTime expiresAt,
        OffsetDateTime cancelledAt,
        String cancellationReason,
        OffsetDateTime createdAt,
        Long showId,
        Long tmdbMovieId,
        String movieTitle,
        String posterUrl,
        String language,
        OffsetDateTime showTime,
        String theatreName,
        String city,
        String screenName,
        List<BookingSeatDTO> seats,
        Long ticketId,
        String ticketCode,
        String paymentStatus,
        String refundStatus
) {
}
