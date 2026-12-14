package com.movieticket.booking.show.dto;

import java.math.BigDecimal;

public record ShowSeatDTO(
        Long showSeatId,
        Long seatId,
        String seatRow,
        Integer seatNumber,
        String seatCode,
        String seatType,
        BigDecimal price,
        String status
) {
}
