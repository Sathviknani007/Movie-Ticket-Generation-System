package com.movieticket.booking.customer.controller;

import com.movieticket.booking.common.response.ApiResponse;
import com.movieticket.booking.customer.dto.CustomerProfileDTO;
import com.movieticket.booking.customer.dto.UpdateCustomerRequestDTO;
import com.movieticket.booking.customer.service.CustomerService;
import com.movieticket.booking.security.SecurityUtils;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/customers")
@Tag(name = "Customer", description = "Authenticated customer profile endpoints")
@SecurityRequirement(name = "cookieAuth")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping("/me")
    @Operation(summary = "Get current customer profile")
    public ResponseEntity<ApiResponse<CustomerProfileDTO>> getProfile() {
        return ResponseEntity.ok(ApiResponse.ok(customerService.getProfile(SecurityUtils.getCurrentCustomerId())));
    }

    @PutMapping("/me")
    @Operation(summary = "Update current customer profile")
    public ResponseEntity<ApiResponse<CustomerProfileDTO>> updateProfile(
            @Valid @RequestBody UpdateCustomerRequestDTO request
    ) {
        CustomerProfileDTO updated = customerService.updateProfile(SecurityUtils.getCurrentCustomerId(), request);
        return ResponseEntity.ok(ApiResponse.ok("Profile updated", updated));
    }
}
