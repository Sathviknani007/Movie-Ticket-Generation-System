package com.movieticket.booking.security;

import com.movieticket.booking.common.exception.UnauthorizedAccessException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

public final class SecurityUtils {

    private SecurityUtils() {}

    public static CustomerUserDetails getCurrentCustomer() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof CustomerUserDetails details)) {
            throw new UnauthorizedAccessException("Authenticated customer context not found");
        }
        return details;
    }

    public static Long getCurrentCustomerId() {
        return getCurrentCustomer().getCustomerId();
    }
}
