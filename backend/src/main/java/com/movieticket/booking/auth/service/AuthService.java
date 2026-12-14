package com.movieticket.booking.auth.service;

import com.movieticket.booking.auth.dto.AuthResponseDTO;
import com.movieticket.booking.auth.dto.LoginRequestDTO;
import com.movieticket.booking.auth.dto.RegisterRequestDTO;
import com.movieticket.booking.common.exception.DuplicateResourceException;
import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.config.AppProperties;
import com.movieticket.booking.customer.entity.Customer;
import com.movieticket.booking.customer.repository.CustomerRepository;
import com.movieticket.booking.notification.event.CustomerRegisteredEvent;
import com.movieticket.booking.security.CustomerUserDetails;
import com.movieticket.booking.security.JwtService;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;

@Service
public class AuthService {

    private final CustomerRepository customerRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final AppProperties appProperties;
    private final ApplicationEventPublisher eventPublisher;

    public AuthService(
            CustomerRepository customerRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            AppProperties appProperties,
            ApplicationEventPublisher eventPublisher
    ) {
        this.customerRepository = customerRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.appProperties = appProperties;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public AuthResponseDTO register(RegisterRequestDTO request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (customerRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new DuplicateResourceException("An account with this email already exists");
        }

        Customer customer = new Customer();
        customer.setName(request.name().trim());
        customer.setEmail(normalizedEmail);
        customer.setPasswordHash(passwordEncoder.encode(request.password()));
        customer.setRole("CUSTOMER");

        Customer saved = customerRepository.save(customer);
        eventPublisher.publishEvent(new CustomerRegisteredEvent(saved.getId(), saved.getName(), saved.getEmail()));

        return toAuthResponse(saved);
    }

    public LoginResult login(LoginRequestDTO request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(), request.password())
        );

        CustomerUserDetails userDetails = (CustomerUserDetails) authentication.getPrincipal();
        String jwt = jwtService.generateToken(userDetails);
        ResponseCookie cookie = buildAuthCookie(jwt, Duration.ofMillis(appProperties.getJwt().getExpirationMs()));

        AuthResponseDTO response = new AuthResponseDTO(
                userDetails.getCustomerId(),
                userDetails.getName(),
                userDetails.getEmail(),
                "CUSTOMER"
        );
        return new LoginResult(response, cookie);
    }

    public ResponseCookie logoutCookie() {
        return buildAuthCookie("", Duration.ZERO);
    }

    @Transactional(readOnly = true)
    public AuthResponseDTO getCurrentCustomer(Long customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        return toAuthResponse(customer);
    }

    private ResponseCookie buildAuthCookie(String value, Duration maxAge) {
        return ResponseCookie.from(appProperties.getJwt().getCookieName(), value)
                .httpOnly(true)
                .secure(appProperties.getJwt().isCookieSecure())
                .sameSite(appProperties.getJwt().getCookieSameSite())
                .path("/")
                .maxAge(maxAge)
                .build();
    }

    private AuthResponseDTO toAuthResponse(Customer customer) {
        return new AuthResponseDTO(
                customer.getId(),
                customer.getName(),
                customer.getEmail(),
                customer.getRole()
        );
    }

    public record LoginResult(AuthResponseDTO customer, ResponseCookie cookie) {}
}
