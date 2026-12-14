package com.movieticket.booking.ticket;

import com.movieticket.booking.booking.dto.BookingResponseDTO;
import com.movieticket.booking.booking.dto.CreateBookingRequestDTO;
import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.booking.entity.BookingStatus;
import com.movieticket.booking.booking.repository.BookingRepository;
import com.movieticket.booking.booking.service.BookingService;
import com.movieticket.booking.common.exception.AppException;
import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.customer.entity.Customer;
import com.movieticket.booking.customer.repository.CustomerRepository;
import com.movieticket.booking.payment.repository.PaymentRepository;
import com.movieticket.booking.qr.service.QrCodeService;
import com.movieticket.booking.screen.entity.Screen;
import com.movieticket.booking.screen.repository.ScreenRepository;
import com.movieticket.booking.seat.entity.Seat;
import com.movieticket.booking.seat.entity.SeatType;
import com.movieticket.booking.seat.repository.SeatRepository;
import com.movieticket.booking.show.entity.Show;
import com.movieticket.booking.show.entity.ShowSeat;
import com.movieticket.booking.show.entity.ShowSeatStatus;
import com.movieticket.booking.show.entity.ShowStatus;
import com.movieticket.booking.show.repository.ShowRepository;
import com.movieticket.booking.show.repository.ShowSeatRepository;
import com.movieticket.booking.theatre.entity.Theatre;
import com.movieticket.booking.theatre.repository.TheatreRepository;
import com.movieticket.booking.ticket.dto.TicketVerificationDTO;
import com.movieticket.booking.ticket.entity.Ticket;
import com.movieticket.booking.ticket.repository.TicketRepository;
import com.movieticket.booking.ticket.service.TicketService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class TicketServiceTest {

    @Autowired private TicketService ticketService;
    @Autowired private QrCodeService qrCodeService;
    @Autowired private BookingService bookingService;
    @Autowired private TicketRepository ticketRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private BookingRepository bookingRepository;
    @Autowired private ShowSeatRepository showSeatRepository;
    @Autowired private ShowRepository showRepository;
    @Autowired private SeatRepository seatRepository;
    @Autowired private ScreenRepository screenRepository;
    @Autowired private TheatreRepository theatreRepository;
    @Autowired private CustomerRepository customerRepository;

    private Customer customer;
    private Booking confirmedBooking;

    @BeforeEach
    void setUp() {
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
        customer.setName("Ticket Holder");
        customer.setEmail("ticket@test.com");
        customer.setPasswordHash("hash");
        customer = customerRepository.save(customer);

        Theatre theatre = new Theatre();
        theatre.setName("Cinepolis Nexus");
        theatre.setCity("Bengaluru");
        theatre.setAddress("Whitefield");
        theatre = theatreRepository.save(theatre);

        Screen screen = new Screen();
        screen.setTheatre(theatre);
        screen.setName("Screen 1");
        screen.setTotalSeats(1);
        screen = screenRepository.save(screen);

        Seat seat = new Seat();
        seat.setScreen(screen);
        seat.setSeatRow("B");
        seat.setSeatNumber(5);
        seat.setSeatCode("B5");
        seat.setSeatType(SeatType.PREMIUM);
        seat.setPriceMultiplier(new BigDecimal("1.25"));
        seat = seatRepository.save(seat);

        Show show = new Show();
        show.setTmdbMovieId(157336L);
        show.setMovieTitle("Interstellar");
        show.setLanguage("English");
        show.setScreen(screen);
        show.setShowTime(OffsetDateTime.now().plusDays(2));
        show.setEndTime(OffsetDateTime.now().plusDays(2).plusHours(3));
        show.setBasePrice(new BigDecimal("200.00"));
        show.setStatus(ShowStatus.ACTIVE);
        show = showRepository.save(show);

        ShowSeat showSeat = new ShowSeat();
        showSeat.setShow(show);
        showSeat.setSeat(seat);
        showSeat.setPrice(new BigDecimal("250.00"));
        showSeat.setStatus(ShowSeatStatus.AVAILABLE);
        showSeat = showSeatRepository.save(showSeat);

        BookingResponseDTO created = bookingService.createBooking(
                customer.getId(), new CreateBookingRequestDTO(show.getId(), List.of(showSeat.getId())));

        confirmedBooking = bookingRepository.findDetailedById(created.bookingId()).orElseThrow();
        confirmedBooking.setStatus(BookingStatus.CONFIRMED);
        confirmedBooking = bookingRepository.save(confirmedBooking);
    }

    @Test
    void qrGeneration_producesValidPngBytes() {
        byte[] png = qrCodeService.generateQrCodePng("http://localhost:5173/tickets/verify/abc", 200, 200);
        assertThat(png.length).isGreaterThan(100);
        assertThat(png[0]).isEqualTo((byte) 0x89);
        assertThat(png[1]).isEqualTo((byte) 0x50);
    }

    @Test
    void verifyTicket_validToken_returnsValidDetails() {
        Ticket ticket = ticketService.issueTicketForBooking(confirmedBooking);
        TicketVerificationDTO verified = ticketService.verifyTicketByToken(ticket.getVerificationToken());

        assertThat(verified.valid()).isTrue();
        assertThat(verified.ticketCode()).isEqualTo(ticket.getTicketCode());
        assertThat(verified.movieTitle()).isEqualTo("Interstellar");
    }

    @Test
    void verifyTicket_invalidToken_throwsNotFound() {
        assertThatThrownBy(() -> ticketService.verifyTicketByToken("non-existent-token-12345"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void verifyTicket_cancelledTicket_rejected() {
        Ticket ticket = ticketService.issueTicketForBooking(confirmedBooking);
        bookingService.cancelBooking(customer.getId(), confirmedBooking.getId(), "Cancelled");

        assertThatThrownBy(() -> ticketService.verifyTicketByToken(ticket.getVerificationToken()))
                .isInstanceOf(AppException.class)
                .hasMessageContaining("cancelled");
    }

    @Test
    void downloadTicketPdf_producesValidPdfBytes() {
        Ticket ticket = ticketService.issueTicketForBooking(confirmedBooking);
        TicketService.PdfDownloadResult pdf = ticketService.downloadTicketPdf(customer.getId(), ticket.getId());

        assertThat(pdf.filename()).endsWith(".pdf");
        String header = new String(pdf.pdfBytes(), 0, 4, StandardCharsets.US_ASCII);
        assertThat(header).isEqualTo("%PDF");
    }
}
