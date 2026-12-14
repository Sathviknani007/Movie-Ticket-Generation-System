package com.movieticket.booking.ticket.dto;

import java.time.OffsetDateTime;
import java.util.List;

public record TicketVerificationDTO(
        boolean valid,
        String ticketCode,
        String ticketStatus,
        String bookingReference,
        String bookingStatus,
        String movieTitle,
        String theatreName,
        String city,
        String screenName,
        OffsetDateTime showTime,
        List<String> seats,
        String customerName,
        OffsetDateTime issuedAt
) {
}
