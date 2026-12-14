package com.movieticket.booking.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.time.OffsetDateTime;
import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiError {

    private final boolean success = false;
    private final String errorCode;
    private final String message;
    private final Map<String, String> fieldErrors;
    private final String path;
    private final OffsetDateTime timestamp;

    public ApiError(String errorCode, String message, Map<String, String> fieldErrors, String path) {
        this.errorCode = errorCode;
        this.message = message;
        this.fieldErrors = fieldErrors;
        this.path = path;
        this.timestamp = OffsetDateTime.now();
    }

    public boolean isSuccess() { return success; }
    public String getErrorCode() { return errorCode; }
    public String getMessage() { return message; }
    public Map<String, String> getFieldErrors() { return fieldErrors; }
    public String getPath() { return path; }
    public OffsetDateTime getTimestamp() { return timestamp; }
}
