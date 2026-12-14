package com.movieticket.booking.booking.dto;

import java.math.BigDecimal;

public record BookingSeatDTO(
        Long showSeatId,
        String seatCode,
        BigDecimal price
) {
}
