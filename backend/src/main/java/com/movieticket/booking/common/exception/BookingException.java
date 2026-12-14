package com.movieticket.booking.common.exception;

import org.springframework.http.HttpStatus;

public class BookingException extends AppException {
    public BookingException(String message) {
        super(HttpStatus.BAD_REQUEST, "BOOKING_ERROR", message);
    }

    public BookingException(HttpStatus status, String errorCode, String message) {
        super(status, errorCode, message);
    }
}
