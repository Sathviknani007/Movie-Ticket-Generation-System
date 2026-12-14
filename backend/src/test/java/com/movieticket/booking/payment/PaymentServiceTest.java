package com.movieticket.booking.payment;

import com.movieticket.booking.booking.dto.BookingResponseDTO;
import com.movieticket.booking.booking.dto.CreateBookingRequestDTO;
import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.booking.entity.BookingStatus;
import com.movieticket.booking.booking.repository.BookingRepository;
import com.movieticket.booking.booking.service.BookingService;
import com.movieticket.booking.common.exception.BookingException;
import com.movieticket.booking.common.exception.UnauthorizedAccessException;
import com.movieticket.booking.customer.entity.Customer;
import com.movieticket.booking.customer.repository.CustomerRepository;
import com.movieticket.booking.notification.repository.NotificationLogRepository;
import com.movieticket.booking.payment.dto.*;
import com.movieticket.booking.payment.entity.Payment;
import com.movieticket.booking.payment.entity.PaymentStatus;
import com.movieticket.booking.payment.entity.RefundStatus;
import com.movieticket.booking.payment.repository.PaymentRepository;
import com.movieticket.booking.payment.service.PaymentService;
import com.movieticket.booking.screen.entity.Screen;
import com.movieticket.booking.screen.repository.ScreenRepository;
import com.movieticket.booking.seat.entity.Seat;
import com.movieticket.booking.seat.entity.SeatType;
import com.movieticket.booking.seat.repository.SeatRepository;
import com.movieticket.booking.security.CustomerUserDetails;
import com.movieticket.booking.security.JwtService;
import com.movieticket.booking.show.entity.Show;
import com.movieticket.booking.show.entity.ShowSeat;
import com.movieticket.booking.show.entity.ShowSeatStatus;
import com.movieticket.booking.show.entity.ShowStatus;
import com.movieticket.booking.show.repository.ShowRepository;
import com.movieticket.booking.show.repository.ShowSeatRepository;
import com.movieticket.booking.theatre.entity.Theatre;
import com.movieticket.booking.theatre.repository.TheatreRepository;
import com.movieticket.booking.ticket.repository.TicketRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PaymentServiceTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private PaymentService paymentService;
    @Autowired private BookingService bookingService;
    @Autowired private NotificationLogRepository notificationLogRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private TicketRepository ticketRepository;
    @Autowired private BookingRepository bookingRepository;
    @Autowired private ShowSeatRepository showSeatRepository;
    @Autowired private ShowRepository showRepository;
    @Autowired private SeatRepository seatRepository;
    @Autowired private ScreenRepository screenRepository;
    @Autowired private TheatreRepository theatreRepository;
    @Autowired private CustomerRepository customerRepository;

    private Customer customer;
    private Customer otherCustomer;
    private Show show;
    private ShowSeat showSeat;

    @BeforeEach
    void setUp() {
        notificationLogRepository.deleteAll();
        ticketRepository.deleteAll();
        paymentRepository.deleteAll();
        bookingRepository.deleteAll();
        showSeatRepository.deleteAll();
        showRepository.deleteAll();
        seatRepository.deleteAll();
        screenRepository.deleteAll();
        theatreRepository.deleteAll();
        customerRepository.deleteAll();

        customer = new Customer();
        customer.setName("Test Customer");
        customer.setEmail("pay@test.com");
        customer.setPasswordHash("hash");
        customer = customerRepository.save(customer);

        otherCustomer = new Customer();
        otherCustomer.setName("Other Customer");
        otherCustomer.setEmail("other@test.com");
        otherCustomer.setPasswordHash("hash");
        otherCustomer = customerRepository.save(otherCustomer);

        Theatre theatre = new Theatre();
        theatre.setName("INOX Garuda");
        theatre.setCity("Bengaluru");
        theatre.setAddress("Magrath Rd");
        theatre = theatreRepository.save(theatre);

        Screen screen = new Screen();
        screen.setTheatre(theatre);
        screen.setName("Audi 1");
        screen.setTotalSeats(1);
        screen = screenRepository.save(screen);

        Seat seat = new Seat();
        seat.setScreen(screen);
        seat.setSeatRow("A");
        seat.setSeatNumber(1);
        seat.setSeatCode("A1");
        seat.setSeatType(SeatType.REGULAR);
        seat.setPriceMultiplier(BigDecimal.ONE);
        seat = seatRepository.save(seat);

        show = new Show();
        show.setTmdbMovieId(27205L);
        show.setMovieTitle("Inception");
        show.setLanguage("English");
        show.setScreen(screen);
        show.setShowTime(OffsetDateTime.now().plusDays(1));
        show.setEndTime(OffsetDateTime.now().plusDays(1).plusHours(2));
        show.setBasePrice(new BigDecimal("250.00"));
        show.setStatus(ShowStatus.ACTIVE);
        show = showRepository.save(show);

        showSeat = new ShowSeat();
        showSeat.setShow(show);
        showSeat.setSeat(seat);
        showSeat.setPrice(new BigDecimal("250.00"));
        showSeat.setStatus(ShowSeatStatus.AVAILABLE);
        showSeat = showSeatRepository.save(showSeat);
    }

    @Test
    void initiatePayment_succeedsAndReusesPendingPayment() {
        BookingResponseDTO booking = bookingService.createBooking(
                customer.getId(), new CreateBookingRequestDTO(show.getId(), List.of(showSeat.getId())));

        InitiatePaymentResponseDTO first = paymentService.initiatePayment(
                customer.getId(), new InitiatePaymentRequestDTO(booking.bookingId()));
        InitiatePaymentResponseDTO second = paymentService.initiatePayment(
                customer.getId(), new InitiatePaymentRequestDTO(booking.bookingId()));

        assertThat(first.paymentId()).isNotNull();
        assertThat(first.transactionReference()).startsWith("MOCK-TXN-");
        assertThat(first.amount()).isEqualByComparingTo("250.00");
        assertThat(first.status()).isEqualTo("PENDING");
        assertThat(first.availablePaymentOptions()).contains("MOCK_CARD", "MOCK_UPI", "MOCK_NETBANKING");
        assertThat(second.paymentId()).isEqualTo(first.paymentId());
    }

    @Test
    void initiatePayment_rejectsInvalidOrExpiredBooking() {
        BookingResponseDTO booking = bookingService.createBooking(
                customer.getId(), new CreateBookingRequestDTO(show.getId(), List.of(showSeat.getId())));

        Booking entity = bookingRepository.findById(booking.bookingId()).orElseThrow();
        entity.setExpiresAt(OffsetDateTime.now().minusMinutes(1));
        bookingRepository.save(entity);

        assertThatThrownBy(() -> paymentService.initiatePayment(
                customer.getId(), new InitiatePaymentRequestDTO(booking.bookingId())))
                .isInstanceOf(BookingException.class)
                .hasMessageContaining("expired");
    }

    @Test
    void processPayment_success_confirmsBookingAndGeneratesTicket() {
        BookingResponseDTO booking = bookingService.createBooking(
                customer.getId(), new CreateBookingRequestDTO(show.getId(), List.of(showSeat.getId())));
        InitiatePaymentResponseDTO initiated = paymentService.initiatePayment(
                customer.getId(), new InitiatePaymentRequestDTO(booking.bookingId()));

        ProcessPaymentResponseDTO processed = paymentService.processPayment(
                customer.getId(),
                initiated.paymentId(),
                new ProcessPaymentRequestDTO(MockPaymentOutcome.SUCCESS, "MOCK_UPI", null)
        );

        assertThat(processed.paymentStatus()).isEqualTo("SUCCESS");
        assertThat(processed.bookingStatus()).isEqualTo("CONFIRMED");
        assertThat(processed.ticketId()).isNotNull();
        assertThat(processed.ticketCode()).startsWith("TKT-");

        Booking confirmed = bookingRepository.findById(booking.bookingId()).orElseThrow();
        assertThat(confirmed.getStatus()).isEqualTo(BookingStatus.CONFIRMED);
        assertThat(ticketRepository.findByBookingId(booking.bookingId())).isPresent();
        assertThat(showSeatRepository.findById(showSeat.getId()).orElseThrow().getStatus())
                .isEqualTo(ShowSeatStatus.BOOKED);
    }

    @Test
    void processPayment_failed_doesNotConfirmBookingOrGenerateTicket() {
        BookingResponseDTO booking = bookingService.createBooking(
                customer.getId(), new CreateBookingRequestDTO(show.getId(), List.of(showSeat.getId())));
        InitiatePaymentResponseDTO initiated = paymentService.initiatePayment(
                customer.getId(), new InitiatePaymentRequestDTO(booking.bookingId()));

        ProcessPaymentResponseDTO processed = paymentService.processPayment(
                customer.getId(),
                initiated.paymentId(),
                new ProcessPaymentRequestDTO(MockPaymentOutcome.FAILED, "MOCK_CARD", "Insufficient mock balance")
        );

        assertThat(processed.paymentStatus()).isEqualTo("FAILED");
        assertThat(processed.bookingStatus()).isEqualTo("PENDING");
        assertThat(processed.ticketId()).isNull();
        assertThat(processed.ticketCode()).isNull();

        Booking stillPending = bookingRepository.findById(booking.bookingId()).orElseThrow();
        assertThat(stillPending.getStatus()).isEqualTo(BookingStatus.PENDING);
        assertThat(ticketRepository.findByBookingId(booking.bookingId())).isEmpty();
    }

    @Test
    void processPayment_duplicateProcessing_isRejected() {
        BookingResponseDTO booking = bookingService.createBooking(
                customer.getId(), new CreateBookingRequestDTO(show.getId(), List.of(showSeat.getId())));
        InitiatePaymentResponseDTO initiated = paymentService.initiatePayment(
                customer.getId(), new InitiatePaymentRequestDTO(booking.bookingId()));

        paymentService.processPayment(
                customer.getId(),
                initiated.paymentId(),
                new ProcessPaymentRequestDTO(MockPaymentOutcome.SUCCESS, "MOCK_CARD", null)
        );

        assertThatThrownBy(() -> paymentService.processPayment(
                customer.getId(),
                initiated.paymentId(),
                new ProcessPaymentRequestDTO(MockPaymentOutcome.SUCCESS, "MOCK_CARD", null)
        ))
                .isInstanceOf(BookingException.class)
                .hasMessageContaining("already been finalized");
    }

    @Test
    void customerCannotAccessAnotherCustomersPayment() throws Exception {
        BookingResponseDTO booking = bookingService.createBooking(
                customer.getId(), new CreateBookingRequestDTO(show.getId(), List.of(showSeat.getId())));
        InitiatePaymentResponseDTO initiated = paymentService.initiatePayment(
                customer.getId(), new InitiatePaymentRequestDTO(booking.bookingId()));

        assertThatThrownBy(() -> paymentService.getPayment(otherCustomer.getId(), initiated.paymentId()))
                .isInstanceOf(UnauthorizedAccessException.class);

        String otherJwt = jwtService.generateToken(new CustomerUserDetails(otherCustomer));
        mockMvc.perform(get("/api/v1/payments/" + initiated.paymentId())
                        .cookie(new Cookie("mtb_auth_token", otherJwt)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode").value("ACCESS_DENIED"));
    }

    @Test
    void frontendCannotManipulatePayableAmount() throws Exception {
        BookingResponseDTO booking = bookingService.createBooking(
                customer.getId(), new CreateBookingRequestDTO(show.getId(), List.of(showSeat.getId())));

        MvcResult csrfResult = mockMvc.perform(get("/api/v1/auth/csrf")).andReturn();
        Cookie xsrfCookie = csrfResult.getResponse().getCookie("XSRF-TOKEN");
        String jwt = jwtService.generateToken(new CustomerUserDetails(customer));

        String manipulatedPayload = """
                {"bookingId": %d, "amount": 1.00, "totalAmount": 0.01}
                """.formatted(booking.bookingId());

        mockMvc.perform(post("/api/v1/payments/initiate")
                        .cookie(new Cookie("mtb_auth_token", jwt), xsrfCookie)
                        .header("X-XSRF-TOKEN", xsrfCookie.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(manipulatedPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.amount").value(250.00));
    }

    @Test
    void verifyPayment_returnsCorrectStatusAndDetails() {
        BookingResponseDTO booking = bookingService.createBooking(
                customer.getId(), new CreateBookingRequestDTO(show.getId(), List.of(showSeat.getId())));
        InitiatePaymentResponseDTO initiated = paymentService.initiatePayment(
                customer.getId(), new InitiatePaymentRequestDTO(booking.bookingId()));

        PaymentDetailsResponseDTO before = paymentService.getPayment(customer.getId(), initiated.paymentId());
        assertThat(before.status()).isEqualTo("PENDING");

        paymentService.processPayment(
                customer.getId(),
                initiated.paymentId(),
                new ProcessPaymentRequestDTO(MockPaymentOutcome.SUCCESS, "MOCK_NETBANKING", null)
        );

        PaymentDetailsResponseDTO after = paymentService.getPayment(customer.getId(), initiated.paymentId());
        assertThat(after.status()).isEqualTo("SUCCESS");
        assertThat(after.paymentMethod()).isEqualTo("MOCK_NETBANKING");
        assertThat(after.transactionReference()).isEqualTo(initiated.transactionReference());
        assertThat(after.createdAt()).isNotNull();
        assertThat(after.updatedAt()).isNotNull();
    }

    @Test
    void cancelConfirmedBooking_processesMockRefund() {
        BookingResponseDTO booking = bookingService.createBooking(
                customer.getId(), new CreateBookingRequestDTO(show.getId(), List.of(showSeat.getId())));
        InitiatePaymentResponseDTO initiated = paymentService.initiatePayment(
                customer.getId(), new InitiatePaymentRequestDTO(booking.bookingId()));

        paymentService.processPayment(
                customer.getId(),
                initiated.paymentId(),
                new ProcessPaymentRequestDTO(MockPaymentOutcome.SUCCESS, "MOCK_CARD", null)
        );

        bookingService.cancelBooking(customer.getId(), booking.bookingId(), "Plans changed");

        Payment refunded = paymentRepository.findById(initiated.paymentId()).orElseThrow();
        assertThat(refunded.getStatus()).isEqualTo(PaymentStatus.REFUNDED);
        assertThat(refunded.getRefundStatus()).isEqualTo(RefundStatus.PROCESSED);
        assertThat(refunded.getRefundReference()).startsWith("MOCK-REF-");
    }
}
