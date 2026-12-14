package com.movieticket.booking.security;

import com.movieticket.booking.config.AppProperties;
import com.movieticket.booking.customer.entity.Customer;
import org.junit.jupiter.api.Test;

import java.security.SecureRandom;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    @Test
    void base64EncodedSecret_isDecodedAndSignsValidToken() {
        byte[] randomBytes = new byte[32];
        new SecureRandom().nextBytes(randomBytes);
        String base64Secret = Base64.getEncoder().encodeToString(randomBytes);

        AppProperties props = new AppProperties();
        props.getJwt().setSecret(base64Secret);
        props.getJwt().setExpirationMs(60000L);

        JwtService jwtService = new JwtService(props);

        Customer customer = new Customer();
        customer.setId(42L);
        customer.setName("JWT User");
        customer.setEmail("jwt@test.com");
        customer.setPasswordHash("hash");

        String token = jwtService.generateToken(new CustomerUserDetails(customer));
        assertThat(jwtService.isTokenValid(token)).isTrue();
        assertThat(jwtService.extractEmail(token)).isEqualTo("jwt@test.com");
    }
}
