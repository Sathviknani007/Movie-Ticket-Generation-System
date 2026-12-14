package com.movieticket.booking.customer.service;

import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.customer.dto.CustomerProfileDTO;
import com.movieticket.booking.customer.dto.UpdateCustomerRequestDTO;
import com.movieticket.booking.customer.entity.Customer;
import com.movieticket.booking.customer.repository.CustomerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;

    public CustomerService(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    @Transactional(readOnly = true)
    public CustomerProfileDTO getProfile(Long customerId) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        return toDTO(customer);
    }

    @Transactional
    public CustomerProfileDTO updateProfile(Long customerId, UpdateCustomerRequestDTO request) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));
        customer.setName(request.name().trim());
        Customer updated = customerRepository.save(customer);
        return toDTO(updated);
    }

    private CustomerProfileDTO toDTO(Customer customer) {
        return new CustomerProfileDTO(
                customer.getId(),
                customer.getName(),
                customer.getEmail(),
                customer.getRole(),
                customer.getCreatedAt()
        );
    }
}
