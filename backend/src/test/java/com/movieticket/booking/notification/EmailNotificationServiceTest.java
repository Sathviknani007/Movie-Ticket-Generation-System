package com.movieticket.booking.notification;

import com.movieticket.booking.booking.dto.BookingResponseDTO;
import com.movieticket.booking.booking.dto.CreateBookingRequestDTO;
import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.booking.entity.BookingStatus;
import com.movieticket.booking.booking.repository.BookingRepository;
import com.movieticket.booking.booking.service.BookingService;
import com.movieticket.booking.customer.entity.Customer;
import com.movieticket.booking.customer.repository.CustomerRepository;
import com.movieticket.booking.notification.entity.NotificationLog;
import com.movieticket.booking.notification.entity.NotificationStatus;
import com.movieticket.booking.notification.repository.NotificationLogRepository;
import com.movieticket.booking.notification.service.EmailNotificationService;
import com.movieticket.booking.payment.repository.PaymentRepository;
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
import com.movieticket.booking.ticket.repository.TicketRepository;
import com.movieticket.booking.ticket.service.TicketService;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@SpringBootTest
@ActiveProfiles("test")
class EmailNotificationServiceTest {

    @Autowired private EmailNotificationService emailNotificationService;
    @Autowired private NotificationLogRepository notificationLogRepository;
    @Autowired private BookingService bookingService;
    @Autowired private TicketService ticketService;
    @Autowired private TicketRepository ticketRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private BookingRepository bookingRepository;
    @Autowired private ShowSeatRepository showSeatRepository;
    @Autowired private ShowRepository showRepository;
    @Autowired private SeatRepository seatRepository;
    @Autowired private ScreenRepository screenRepository;
    @Autowired private TheatreRepository theatreRepository;
    @Autowired private CustomerRepository customerRepository;

    @MockitoBean
    private JavaMailSender mailSender;

    private Booking confirmedBooking;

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

        Customer customer = new Customer();
        customer.setName("Mail User");
        customer.setEmail("mail@test.com");
        customer.setPasswordHash("hash");
        customer = customerRepository.save(customer);

        Theatre theatre = new Theatre();
        theatre.setName("PVR Orion");
        theatre.setCity("Bengaluru");
        theatre.setAddress("Rajajinagar");
        theatre = theatreRepository.save(theatre);

        Screen screen = new Screen();
        screen.setTheatre(theatre);
        screen.setName("Screen 1");
        screen.setTotalSeats(1);
        screen = screenRepository.save(screen);

        Seat seat = new Seat();
        seat.setScreen(screen);
        seat.setSeatRow("C");
        seat.setSeatNumber(3);
        seat.setSeatCode("C3");
        seat.setSeatType(SeatType.PREMIUM);
        seat.setPriceMultiplier(new BigDecimal("1.25"));
        seat = seatRepository.save(seat);

        Show show = new Show();
        show.setTmdbMovieId(27205L);
        show.setMovieTitle("Inception");
        show.setLanguage("English");
        show.setScreen(screen);
        show.setShowTime(OffsetDateTime.now().plusDays(1));
        show.setEndTime(OffsetDateTime.now().plusDays(1).plusHours(2));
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
        ticketService.issueTicketForBooking(confirmedBooking);
    }

    @Test
    void bookingConfirmationEmail_sendsWithPdfAttachmentAndLogsSuccess() {
        MimeMessage mimeMessage = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);

        emailNotificationService.sendBookingConfirmationEmail(confirmedBooking.getId());

        verify(mailSender, times(1)).send(any(MimeMessage.class));
        List<NotificationLog> logs = notificationLogRepository.findByBookingIdOrderByCreatedAtDesc(confirmedBooking.getId());
        assertThat(logs).hasSize(1);
        assertThat(logs.get(0).getStatus()).isEqualTo(NotificationStatus.SENT);
    }

    @Test
    void bookingConfirmationEmail_smtpFailure_logsFailedWithoutThrowing() {
        MimeMessage mimeMessage = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);
        doThrow(new MailSendException("SMTP server unreachable"))
                .when(mailSender).send(any(MimeMessage.class));

        emailNotificationService.sendBookingConfirmationEmail(confirmedBooking.getId());

        List<NotificationLog> logs = notificationLogRepository.findByBookingIdOrderByCreatedAtDesc(confirmedBooking.getId());
        assertThat(logs).hasSize(1);
        assertThat(logs.get(0).getStatus()).isEqualTo(NotificationStatus.FAILED);
        assertThat(logs.get(0).getErrorMessage()).contains("SMTP server unreachable");
    }
}
