package com.movieticket.booking.auth.controller;

import com.movieticket.booking.auth.dto.AuthResponseDTO;
import com.movieticket.booking.auth.dto.LoginRequestDTO;
import com.movieticket.booking.auth.dto.RegisterRequestDTO;
import com.movieticket.booking.auth.service.AuthService;
import com.movieticket.booking.common.response.ApiResponse;
import com.movieticket.booking.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Customer registration, login, logout, and session endpoints")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new customer account")
    public ResponseEntity<ApiResponse<AuthResponseDTO>> register(@Valid @RequestBody RegisterRequestDTO request) {
        AuthResponseDTO customer = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Registration successful", customer));
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate customer and set HttpOnly JWT cookie")
    public ResponseEntity<ApiResponse<AuthResponseDTO>> login(@Valid @RequestBody LoginRequestDTO request) {
        AuthService.LoginResult result = authService.login(request);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, result.cookie().toString())
                .body(ApiResponse.ok("Login successful", result.customer()));
    }

    @PostMapping("/logout")
    @Operation(summary = "Clear authentication cookie")
    public ResponseEntity<ApiResponse<Void>> logout() {
        ResponseCookie clearCookie = authService.logoutCookie();
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
                .body(ApiResponse.okMessage("Logged out successfully"));
    }

    @GetMapping("/me")
    @Operation(summary = "Get currently authenticated customer")
    public ResponseEntity<ApiResponse<AuthResponseDTO>> me() {
        AuthResponseDTO customer = authService.getCurrentCustomer(SecurityUtils.getCurrentCustomerId());
        return ResponseEntity.ok(ApiResponse.ok(customer));
    }

    @GetMapping("/csrf")
    @Operation(summary = "Initialize CSRF cookie for SPA clients")
    public ResponseEntity<ApiResponse<Map<String, String>>> csrf(CsrfToken csrfToken) {
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "headerName", csrfToken.getHeaderName(),
                "parameterName", csrfToken.getParameterName(),
                "token", csrfToken.getToken()
        )));
    }
}
