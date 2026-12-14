package com.movieticket.booking.payment.controller;

import com.movieticket.booking.common.response.ApiError;
import com.movieticket.booking.common.response.ApiResponse;
import com.movieticket.booking.payment.dto.*;
import com.movieticket.booking.payment.service.PaymentService;
import com.movieticket.booking.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.ExampleObject;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/payments")
@Tag(
        name = "Mock Payments",
        description = "Internal Mock Payment Gateway endpoints for development and demonstration only (no real financial transactions)."
)
@SecurityRequirement(name = "cookieAuth")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/initiate")
    @Operation(
            summary = "Initiate a mock payment for a pending booking",
            description = "Creates or reuses a PENDING mock payment using the server-side booking total. Never accepts amounts from the client."
    )
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Mock payment initiated"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "401", description = "Authentication required", content = @Content(schema = @Schema(implementation = ApiError.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "403", description = "Booking belongs to another customer", content = @Content(schema = @Schema(implementation = ApiError.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "Booking not found", content = @Content(schema = @Schema(implementation = ApiError.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "Booking is expired or not in PENDING state", content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<ApiResponse<InitiatePaymentResponseDTO>> initiatePayment(
            @Valid @RequestBody InitiatePaymentRequestDTO request
    ) {
        InitiatePaymentResponseDTO response = paymentService.initiatePayment(
                SecurityUtils.getCurrentCustomerId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Mock payment initiated", response));
    }

    @PostMapping("/{paymentId}/process")
    @Operation(
            summary = "Process a mock payment with a simulated outcome (SUCCESS or FAILED)",
            description = "Simulates payment completion. On SUCCESS, confirms the booking and generates a ticket. On FAILED, marks payment failed and leaves booking unconfirmed."
    )
    @io.swagger.v3.oas.annotations.parameters.RequestBody(
            required = true,
            content = @Content(
                    schema = @Schema(implementation = ProcessPaymentRequestDTO.class),
                    examples = {
                            @ExampleObject(
                                    name = "Simulate Successful Payment",
                                    value = "{\"outcome\": \"SUCCESS\", \"paymentMethod\": \"MOCK_UPI\"}"
                            ),
                            @ExampleObject(
                                    name = "Simulate Failed Payment",
                                    value = "{\"outcome\": \"FAILED\", \"paymentMethod\": \"MOCK_CARD\", \"failureReason\": \"Insufficient mock balance\"}"
                            )
                    }
            )
    )
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Mock payment processed"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "400", description = "Validation error", content = @Content(schema = @Schema(implementation = ApiError.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "403", description = "Payment belongs to another customer", content = @Content(schema = @Schema(implementation = ApiError.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "Payment not found", content = @Content(schema = @Schema(implementation = ApiError.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "409", description = "Payment already processed or booking expired", content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<ApiResponse<ProcessPaymentResponseDTO>> processPayment(
            @PathVariable Long paymentId,
            @Valid @RequestBody ProcessPaymentRequestDTO request
    ) {
        ProcessPaymentResponseDTO response = paymentService.processPayment(
                SecurityUtils.getCurrentCustomerId(), paymentId, request);
        return ResponseEntity.ok(ApiResponse.ok(response.message(), response));
    }

    @GetMapping("/{paymentId}")
    @Operation(
            summary = "Verify mock payment status and details",
            description = "Returns the current status, transaction reference, and timestamps for a payment owned by the authenticated customer."
    )
    @ApiResponses({
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "200", description = "Payment details retrieved"),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "403", description = "Payment belongs to another customer", content = @Content(schema = @Schema(implementation = ApiError.class))),
            @io.swagger.v3.oas.annotations.responses.ApiResponse(responseCode = "404", description = "Payment not found", content = @Content(schema = @Schema(implementation = ApiError.class)))
    })
    public ResponseEntity<ApiResponse<PaymentDetailsResponseDTO>> verifyPayment(@PathVariable Long paymentId) {
        PaymentDetailsResponseDTO details = paymentService.getPayment(
                SecurityUtils.getCurrentCustomerId(), paymentId);
        return ResponseEntity.ok(ApiResponse.ok(details));
    }
}
