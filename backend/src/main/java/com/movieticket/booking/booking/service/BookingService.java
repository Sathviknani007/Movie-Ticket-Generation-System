package com.movieticket.booking.booking.service;

import com.movieticket.booking.booking.dto.BookingResponseDTO;
import com.movieticket.booking.booking.dto.BookingSeatDTO;
import com.movieticket.booking.booking.dto.CreateBookingRequestDTO;
import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.booking.entity.BookingSeat;
import com.movieticket.booking.booking.entity.BookingStatus;
import com.movieticket.booking.booking.repository.BookingRepository;
import com.movieticket.booking.common.exception.BookingException;
import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.common.exception.SeatConflictException;
import com.movieticket.booking.common.exception.UnauthorizedAccessException;
import com.movieticket.booking.config.AppProperties;
import com.movieticket.booking.customer.entity.Customer;
import com.movieticket.booking.customer.repository.CustomerRepository;
import com.movieticket.booking.notification.event.BookingCancelledEvent;
import com.movieticket.booking.payment.entity.Payment;
import com.movieticket.booking.payment.repository.PaymentRepository;
import com.movieticket.booking.payment.service.PaymentRefundPort;
import com.movieticket.booking.show.entity.Show;
import com.movieticket.booking.show.entity.ShowSeat;
import com.movieticket.booking.show.entity.ShowSeatStatus;
import com.movieticket.booking.show.entity.ShowStatus;
import com.movieticket.booking.show.repository.ShowRepository;
import com.movieticket.booking.show.repository.ShowSeatRepository;
import com.movieticket.booking.ticket.entity.Ticket;
import com.movieticket.booking.ticket.entity.TicketStatus;
import com.movieticket.booking.ticket.repository.TicketRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class BookingService {

    private static final Logger log = LoggerFactory.getLogger(BookingService.class);

    private final BookingRepository bookingRepository;
    private final CustomerRepository customerRepository;
    private final ShowRepository showRepository;
    private final ShowSeatRepository showSeatRepository;
    private final TicketRepository ticketRepository;
    private final PaymentRepository paymentRepository;
    private final AppProperties appProperties;
    private final ApplicationEventPublisher eventPublisher;
    private final ObjectProvider<PaymentRefundPort> paymentRefundPortProvider;

    public BookingService(
            BookingRepository bookingRepository,
            CustomerRepository customerRepository,
            ShowRepository showRepository,
            ShowSeatRepository showSeatRepository,
            TicketRepository ticketRepository,
            PaymentRepository paymentRepository,
            AppProperties appProperties,
            ApplicationEventPublisher eventPublisher,
            ObjectProvider<PaymentRefundPort> paymentRefundPortProvider
    ) {
        this.bookingRepository = bookingRepository;
        this.customerRepository = customerRepository;
        this.showRepository = showRepository;
        this.showSeatRepository = showSeatRepository;
        this.ticketRepository = ticketRepository;
        this.paymentRepository = paymentRepository;
        this.appProperties = appProperties;
        this.eventPublisher = eventPublisher;
        this.paymentRefundPortProvider = paymentRefundPortProvider;
    }

    @Transactional
    public BookingResponseDTO createBooking(Long customerId, CreateBookingRequestDTO request) {
        List<Long> distinctSeatIds = request.showSeatIds().stream().distinct().sorted().toList();
        int maxSeats = appProperties.getBooking().getMaxSeatsPerBooking();
        if (distinctSeatIds.size() > maxSeats) {
            throw new BookingException("Cannot book more than " + maxSeats + " seats in a single booking");
        }

        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found"));

        Show show = showRepository.findById(request.showId())
                .orElseThrow(() -> new ResourceNotFoundException("Show not found"));

        OffsetDateTime now = OffsetDateTime.now();
        if (show.getStatus() != ShowStatus.ACTIVE || !show.getShowTime().isAfter(now)) {
            throw new BookingException("This show is no longer available for booking");
        }

        List<ShowSeat> showSeats = showSeatRepository.findAllByShowIdAndIdInForUpdate(show.getId(), distinctSeatIds);
        if (showSeats.size() != distinctSeatIds.size()) {
            throw new ResourceNotFoundException("One or more selected seats do not belong to this show");
        }

        for (ShowSeat ss : showSeats) {
            if (ss.getStatus() == ShowSeatStatus.BOOKED) {
                throw new SeatConflictException("Seat " + ss.getSeat().getSeatCode() + " is already booked");
            }
            if (ss.getStatus() == ShowSeatStatus.LOCKED
                    && ss.getLockedUntil() != null
                    && ss.getLockedUntil().isAfter(now)) {
                throw new SeatConflictException("Seat " + ss.getSeat().getSeatCode() + " is currently reserved by another customer");
            }
        }

        BigDecimal totalAmount = showSeats.stream()
                .map(ShowSeat::getPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        OffsetDateTime expiresAt = now.plusMinutes(appProperties.getBooking().getExpiryMinutes());

        Booking booking = new Booking();
        booking.setBookingReference(generateBookingReference());
        booking.setCustomer(customer);
        booking.setShow(show);
        booking.setStatus(BookingStatus.PENDING);
        booking.setTotalAmount(totalAmount);
        booking.setCurrency(appProperties.getPayment().getCurrency());
        booking.setExpiresAt(expiresAt);

        for (ShowSeat ss : showSeats) {
            BookingSeat bs = new BookingSeat();
            bs.setBooking(booking);
            bs.setShowSeat(ss);
            bs.setSeatCode(ss.getSeat().getSeatCode());
            bs.setPrice(ss.getPrice());
            booking.getSeats().add(bs);
        }

        Booking saved = bookingRepository.save(booking);

        for (ShowSeat ss : showSeats) {
            ss.setStatus(ShowSeatStatus.LOCKED);
            ss.setLockedUntil(expiresAt);
            ss.setLockedByBookingId(saved.getId());
        }
        showSeatRepository.saveAll(showSeats);

        return toBookingResponse(saved);
    }

    @Transactional(readOnly = true)
    public BookingResponseDTO getBooking(Long customerId, Long bookingId) {
        Booking booking = bookingRepository.findDetailedById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));
        if (!booking.getCustomer().getId().equals(customerId)) {
            throw new UnauthorizedAccessException("You do not have permission to view this booking");
        }
        return toBookingResponse(booking);
    }

    @Transactional(readOnly = true)
    public List<BookingResponseDTO> getMyBookings(Long customerId) {
        return bookingRepository.findByCustomerIdOrderByCreatedAtDesc(customerId).stream()
                .map(this::toBookingResponse)
                .toList();
    }

    @Transactional
    public BookingResponseDTO cancelBooking(Long customerId, Long bookingId, String reason) {
        Booking booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking not found"));

        if (!booking.getCustomer().getId().equals(customerId)) {
            throw new UnauthorizedAccessException("You do not have permission to cancel this booking");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED) {
            throw new BookingException(HttpStatus.CONFLICT, "ALREADY_CANCELLED", "Booking is already cancelled");
        }
        if (booking.getStatus() == BookingStatus.EXPIRED) {
            throw new BookingException(HttpStatus.CONFLICT, "BOOKING_EXPIRED", "Expired bookings cannot be cancelled");
        }

        OffsetDateTime now = OffsetDateTime.now();
        boolean wasConfirmed = booking.getStatus() == BookingStatus.CONFIRMED;

        if (wasConfirmed) {
            int cutoffHours = appProperties.getBooking().getCancellationCutoffHours();
            OffsetDateTime cutoffTime = booking.getShow().getShowTime().minusHours(cutoffHours);
            if (!now.isBefore(cutoffTime)) {
                throw new BookingException(
                        "Confirmed bookings can only be cancelled at least " + cutoffHours + " hours before showtime"
                );
            }
        }

        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancelledAt(now);
        booking.setCancellationReason(reason != null && !reason.isBlank() ? reason.trim() : "Cancelled by customer");
        bookingRepository.save(booking);

        releaseSeatsForBooking(booking);

        if (wasConfirmed) {
            ticketRepository.findByBookingId(booking.getId()).ifPresent(ticket -> {
                ticket.setStatus(TicketStatus.CANCELLED);
                ticket.setCancelledAt(now);
                ticketRepository.save(ticket);
            });

            PaymentRefundPort refundPort = paymentRefundPortProvider.getIfAvailable();
            if (refundPort != null) {
                refundPort.initiateRefundForCancelledBooking(booking.getId(), booking.getCancellationReason());
            }

            eventPublisher.publishEvent(new BookingCancelledEvent(booking.getId()));
        }

        return toBookingResponse(bookingRepository.findDetailedById(booking.getId()).orElse(booking));
    }

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void releaseExpiredReservations() {
        OffsetDateTime now = OffsetDateTime.now();
        List<Booking> expiredBookings = bookingRepository.findByStatusAndExpiresAtBefore(BookingStatus.PENDING, now);
        for (Booking booking : expiredBookings) {
            booking.setStatus(BookingStatus.EXPIRED);
            bookingRepository.save(booking);
            releaseSeatsForBooking(booking);
            log.info("Expired unpaid booking {} and released seats", booking.getBookingReference());
        }

        List<ShowSeat> strayLockedSeats = showSeatRepository.findExpiredLockedSeats(ShowSeatStatus.LOCKED, now);
        if (!strayLockedSeats.isEmpty()) {
            for (ShowSeat ss : strayLockedSeats) {
                ss.setStatus(ShowSeatStatus.AVAILABLE);
                ss.setLockedUntil(null);
                ss.setLockedByBookingId(null);
            }
            showSeatRepository.saveAll(strayLockedSeats);
        }
    }

    public void releaseSeatsForBooking(Booking booking) {
        List<ShowSeat> lockedSeats = showSeatRepository.findByLockedByBookingIdForUpdate(booking.getId());
        if (lockedSeats.isEmpty()) {
            List<Long> showSeatIds = booking.getSeats().stream()
                    .map(bs -> bs.getShowSeat().getId())
                    .toList();
            if (!showSeatIds.isEmpty()) {
                lockedSeats = showSeatRepository.findAllByShowIdAndIdInForUpdate(booking.getShow().getId(), showSeatIds);
            }
        }
        for (ShowSeat ss : lockedSeats) {
            ss.setStatus(ShowSeatStatus.AVAILABLE);
            ss.setLockedUntil(null);
            ss.setLockedByBookingId(null);
        }
        showSeatRepository.saveAll(lockedSeats);
    }

    private String generateBookingReference() {
        return "BK-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase();
    }

    public BookingResponseDTO toBookingResponse(Booking booking) {
        List<BookingSeatDTO> seatDTOs = booking.getSeats().stream()
                .map(bs -> new BookingSeatDTO(bs.getShowSeat().getId(), bs.getSeatCode(), bs.getPrice()))
                .toList();

        Ticket ticket = ticketRepository.findByBookingId(booking.getId()).orElse(null);
        Payment payment = paymentRepository.findTopByBookingIdOrderByCreatedAtDesc(booking.getId()).orElse(null);

        Show show = booking.getShow();
        return new BookingResponseDTO(
                booking.getId(),
                booking.getBookingReference(),
                booking.getStatus().name(),
                booking.getTotalAmount(),
                booking.getCurrency(),
                booking.getExpiresAt(),
                booking.getCancelledAt(),
                booking.getCancellationReason(),
                booking.getCreatedAt(),
                show.getId(),
                show.getTmdbMovieId(),
                show.getMovieTitle(),
                show.getPosterUrl(),
                show.getLanguage(),
                show.getShowTime(),
                show.getScreen().getTheatre().getName(),
                show.getScreen().getTheatre().getCity(),
                show.getScreen().getName(),
                seatDTOs,
                ticket != null ? ticket.getId() : null,
                ticket != null ? ticket.getTicketCode() : null,
                payment != null ? payment.getStatus().name() : null,
                payment != null ? payment.getRefundStatus().name() : null
        );
    }
}
