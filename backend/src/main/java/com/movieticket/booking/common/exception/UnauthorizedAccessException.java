package com.movieticket.booking.common.exception;

import org.springframework.http.HttpStatus;

public class UnauthorizedAccessException extends AppException {
    public UnauthorizedAccessException(String message) {
        super(HttpStatus.FORBIDDEN, "ACCESS_DENIED", message);
    }
}
