package com.movieticket.booking.payment.service;

import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.booking.entity.BookingStatus;
import com.movieticket.booking.booking.repository.BookingRepository;
import com.movieticket.booking.booking.service.BookingService;
import com.movieticket.booking.common.exception.BookingException;
import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.common.exception.UnauthorizedAccessException;
import com.movieticket.booking.notification.event.BookingConfirmedEvent;
import com.movieticket.booking.notification.event.PaymentFailedEvent;
import com.movieticket.booking.payment.dto.*;
import com.movieticket.booking.payment.entity.Payment;
import com.movieticket.booking.payment.entity.PaymentStatus;
import com.movieticket.booking.payment.entity.RefundStatus;
import com.movieticket.booking.payment.repository.PaymentRepository;
import com.movieticket.booking.show.entity.ShowSeat;
import com.movieticket.booking.show.entity.ShowSeatStatus;
import com.movieticket.booking.show.repository.ShowSeatRepository;
import com.movieticket.booking.ticket.entity.Ticket;
import com.movieticket.booking.ticket.service.TicketIssuancePort;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class PaymentService implements PaymentRefundPort {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);
    private static final String MOCK_NOTICE =
            "MOCK PAYMENT GATEWAY: For development and demonstration only. No real financial transactions are processed.";

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final ShowSeatRepository showSeatRepository;
    private final BookingService bookingService;
    private final MockPaymentGatewayService mockPaymentGatewayService;
    private final ApplicationEventPublisher eventPublisher;
    private final ObjectProvider<TicketIssuancePort> ticketIssuancePortProvider;

    public PaymentService(
            PaymentRepository paymentRepository,
            BookingRepository bookingRepository,
            ShowSeatRepository showSeatRepository,
            BookingService bookingService,
            MockPaymentGatewayService mockPaymentGatewayService,
            ApplicationEventPublisher eventPublisher,
            ObjectProvider<TicketIssuancePort> ticketIssuancePortProvider
    ) {
        this.paymentRepository = paymentRepository;
        this.bookingRepository = bookingRepository;
        this.showSeatRepository = showSeatRepository;
        this.bookingService = bookingService;
        this.mockPaymentGatewayService = mockPaymentGatewayService;
        this.eventPublisher = eventPublisher;
        this.ticketIssuancePortProvider = ticketIssuancePortProvider;
    }

    @Transactional
    public InitiatePaymentResponseDTO initiatePayment(Long customerId, InitiatePaymentRequestDTO request) {
        Booking booking = bookingRepository.findByIdForUpdate(request.bookingId())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        if (!booking.getCustomer().getId().equals(customerId)) {
            throw new UnauthorizedAccessException("You do not have permission to pay for this booking");
        }

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new BookingException(HttpStatus.CONFLICT, "BOOKING_NOT_PENDING",
                    "Payment can only be initiated for PENDING bookings");
        }

        OffsetDateTime now = OffsetDateTime.now();
        if (booking.getExpiresAt().isBefore(now)) {
            booking.setStatus(BookingStatus.EXPIRED);
            bookingRepository.save(booking);
            bookingService.releaseSeatsForBooking(booking);
            throw new BookingException(HttpStatus.CONFLICT, "BOOKING_EXPIRED",
                    "Booking reservation has expired. Please select seats again.");
        }

        List<Payment> existingPending = paymentRepository.findByBookingIdAndStatusIn(
                booking.getId(), List.of(PaymentStatus.PENDING));
        if (!existingPending.isEmpty()) {
            return toInitiateResponse(existingPending.get(0), booking);
        }

        Payment payment = new Payment();
        payment.setBooking(booking);
        payment.setCustomer(booking.getCustomer());
        payment.setTransactionReference(mockPaymentGatewayService.generateTransactionReference());
        payment.setAmount(booking.getTotalAmount());
        payment.setCurrency(booking.getCurrency());
        payment.setStatus(PaymentStatus.PENDING);
        payment.setRefundStatus(RefundStatus.NONE);
        Payment saved = paymentRepository.save(payment);

        return toInitiateResponse(saved, booking);
    }

    @Transactional
    public ProcessPaymentResponseDTO processPayment(
            Long customerId,
            Long paymentId,
            ProcessPaymentRequestDTO request
    ) {
        Payment payment = paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));

        if (!payment.getCustomer().getId().equals(customerId)) {
            throw new UnauthorizedAccessException("You do not have permission to process this payment");
        }

        if (payment.getStatus() != PaymentStatus.PENDING) {
            throw new BookingException(HttpStatus.CONFLICT, "PAYMENT_ALREADY_PROCESSED",
                    "Payment has already been finalized with status: " + payment.getStatus());
        }

        Booking booking = bookingRepository.findByIdForUpdate(payment.getBooking().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        OffsetDateTime now = OffsetDateTime.now();
        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new BookingException(HttpStatus.CONFLICT, "BOOKING_NOT_PENDING",
                    "Associated booking is no longer pending (status: " + booking.getStatus() + ")");
        }

        if (booking.getExpiresAt().isBefore(now)) {
            booking.setStatus(BookingStatus.EXPIRED);
            bookingRepository.save(booking);
            bookingService.releaseSeatsForBooking(booking);

            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason("Booking reservation expired before payment completion");
            paymentRepository.save(payment);

            throw new BookingException(HttpStatus.CONFLICT, "BOOKING_EXPIRED",
                    "Booking reservation has expired. Please select seats again.");
        }

        MockPaymentGatewayService.MockGatewayResult result = mockPaymentGatewayService.processMockTransaction(
                payment, request.outcome(), request.paymentMethod(), request.failureReason());

        payment.setPaymentMethod(result.paymentMethod());

        if (result.success()) {
            payment.setStatus(PaymentStatus.SUCCESS);
            payment.setFailureReason(null);
            paymentRepository.save(payment);

            booking.setStatus(BookingStatus.CONFIRMED);
            bookingRepository.save(booking);

            List<ShowSeat> seats = showSeatRepository.findByLockedByBookingIdForUpdate(booking.getId());
            if (seats.isEmpty()) {
                List<Long> ids = booking.getSeats().stream().map(bs -> bs.getShowSeat().getId()).toList();
                seats = showSeatRepository.findAllByShowIdAndIdInForUpdate(booking.getShow().getId(), ids);
            }
            for (ShowSeat ss : seats) {
                ss.setStatus(ShowSeatStatus.BOOKED);
                ss.setLockedUntil(null);
            }
            showSeatRepository.saveAll(seats);

            Ticket ticket = null;
            TicketIssuancePort issuancePort = ticketIssuancePortProvider.getIfAvailable();
            if (issuancePort != null) {
                ticket = issuancePort.issueTicketForBooking(booking);
            }

            eventPublisher.publishEvent(new BookingConfirmedEvent(booking.getId()));

            return new ProcessPaymentResponseDTO(
                    payment.getId(),
                    booking.getId(),
                    booking.getBookingReference(),
                    payment.getTransactionReference(),
                    payment.getAmount(),
                    payment.getCurrency(),
                    payment.getStatus().name(),
                    booking.getStatus().name(),
                    ticket != null ? ticket.getId() : null,
                    ticket != null ? ticket.getTicketCode() : null,
                    "Mock payment succeeded and booking confirmed"
            );
        }

        payment.setStatus(PaymentStatus.FAILED);
        payment.setFailureReason(result.failureReason());
        paymentRepository.save(payment);

        eventPublisher.publishEvent(new PaymentFailedEvent(booking.getId(), result.failureReason()));

        return new ProcessPaymentResponseDTO(
                payment.getId(),
                booking.getId(),
                booking.getBookingReference(),
                payment.getTransactionReference(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getStatus().name(),
                booking.getStatus().name(),
                null,
                null,
                "Mock payment failed: " + result.failureReason()
        );
    }

    @Transactional(readOnly = true)
    public PaymentDetailsResponseDTO getPayment(Long customerId, Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment not found"));

        if (!payment.getCustomer().getId().equals(customerId)) {
            throw new UnauthorizedAccessException("You do not have permission to view this payment");
        }

        return new PaymentDetailsResponseDTO(
                payment.getId(),
                payment.getBooking().getId(),
                payment.getTransactionReference(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getStatus().name(),
                payment.getPaymentMethod(),
                payment.getRefundStatus().name(),
                payment.getFailureReason(),
                payment.getCreatedAt(),
                payment.getUpdatedAt()
        );
    }

    @Override
    @Transactional
    public void initiateRefundForCancelledBooking(Long bookingId, String reason) {
        Optional<Payment> paymentOpt = paymentRepository.findTopByBookingIdOrderByCreatedAtDesc(bookingId);
        if (paymentOpt.isEmpty()) {
            return;
        }
        Payment payment = paymentOpt.get();
        if (payment.getStatus() != PaymentStatus.SUCCESS) {
            return;
        }
        MockPaymentGatewayService.MockRefundResult refund =
                mockPaymentGatewayService.processMockRefund(payment, reason);
        if (refund.success()) {
            payment.setRefundReference(refund.refundReference());
            payment.setRefundStatus(RefundStatus.PROCESSED);
            payment.setStatus(PaymentStatus.REFUNDED);
            paymentRepository.save(payment);
            log.info("Mock refund processed for bookingId={} ref={}", bookingId, refund.refundReference());
        }
    }

    private InitiatePaymentResponseDTO toInitiateResponse(Payment payment, Booking booking) {
        return new InitiatePaymentResponseDTO(
                payment.getId(),
                booking.getId(),
                booking.getBookingReference(),
                payment.getTransactionReference(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getStatus().name(),
                mockPaymentGatewayService.getAvailablePaymentOptions(),
                MOCK_NOTICE
        );
    }
}
