package com.movieticket.booking.ticket.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public record TicketResponseDTO(
        Long ticketId,
        String ticketCode,
        String status,
        String verificationUrl,
        String qrCodeBase64,
        OffsetDateTime issuedAt,
        Long bookingId,
        String bookingReference,
        String movieTitle,
        String theatreName,
        String city,
        String screenName,
        OffsetDateTime showTime,
        List<String> seats,
        BigDecimal amountPaid,
        String currency,
        String customerName
) {
}
