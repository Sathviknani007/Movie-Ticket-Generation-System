package com.movieticket.booking.common.exception;

import org.springframework.http.HttpStatus;

public class SeatConflictException extends AppException {
    public SeatConflictException(String message) {
        super(HttpStatus.CONFLICT, "SEAT_CONFLICT", message);
    }
}
