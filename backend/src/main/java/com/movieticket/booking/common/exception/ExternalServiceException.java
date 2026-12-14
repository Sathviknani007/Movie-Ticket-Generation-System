package com.movieticket.booking.common.exception;

import org.springframework.http.HttpStatus;

public class ExternalServiceException extends AppException {
    public ExternalServiceException(String errorCode, String message) {
        super(HttpStatus.BAD_GATEWAY, errorCode, message);
    }

    public ExternalServiceException(String errorCode, String message, Throwable cause) {
        super(HttpStatus.BAD_GATEWAY, errorCode, message, cause);
    }
}
