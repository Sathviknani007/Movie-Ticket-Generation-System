package com.movieticket.booking.booking;

import com.movieticket.booking.booking.dto.BookingResponseDTO;
import com.movieticket.booking.booking.dto.CreateBookingRequestDTO;
import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.booking.entity.BookingStatus;
import com.movieticket.booking.booking.repository.BookingRepository;
import com.movieticket.booking.booking.service.BookingService;
import com.movieticket.booking.common.exception.BookingException;
import com.movieticket.booking.common.exception.SeatConflictException;
import com.movieticket.booking.customer.entity.Customer;
import com.movieticket.booking.customer.repository.CustomerRepository;
import com.movieticket.booking.notification.repository.NotificationLogRepository;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@ActiveProfiles("test")
class BookingServiceTest {

    @Autowired private BookingService bookingService;
    @Autowired private NotificationLogRepository notificationLogRepository;
    @Autowired private com.movieticket.booking.ticket.repository.TicketRepository ticketRepository;
    @Autowired private PaymentRepository paymentRepository;
    @Autowired private BookingRepository bookingRepository;
    @Autowired private CustomerRepository customerRepository;
    @Autowired private TheatreRepository theatreRepository;
    @Autowired private ScreenRepository screenRepository;
    @Autowired private SeatRepository seatRepository;
    @Autowired private ShowRepository showRepository;
    @Autowired private ShowSeatRepository showSeatRepository;

    private Customer customer1;
    private Customer customer2;
    private Show show;
    private ShowSeat showSeat1;
    private ShowSeat showSeat2;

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

        customer1 = new Customer();
        customer1.setName("Alice");
        customer1.setEmail("alice@test.com");
        customer1.setPasswordHash("hash");
        customer1 = customerRepository.save(customer1);

        customer2 = new Customer();
        customer2.setName("Bob");
        customer2.setEmail("bob@test.com");
        customer2.setPasswordHash("hash");
        customer2 = customerRepository.save(customer2);

        Theatre theatre = new Theatre();
        theatre.setName("PVR Orion");
        theatre.setCity("Bengaluru");
        theatre.setAddress("Rajajinagar");
        theatre = theatreRepository.save(theatre);

        Screen screen = new Screen();
        screen.setTheatre(theatre);
        screen.setName("Screen 1");
        screen.setTotalSeats(2);
        screen = screenRepository.save(screen);

        Seat seat1 = createSeat(screen, "A", 1, "A1");
        Seat seat2 = createSeat(screen, "A", 2, "A2");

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

        showSeat1 = createShowSeat(show, seat1, new BigDecimal("250.00"));
        showSeat2 = createShowSeat(show, seat2, new BigDecimal("250.00"));
    }

    private Seat createSeat(Screen screen, String row, int num, String code) {
        Seat s = new Seat();
        s.setScreen(screen);
        s.setSeatRow(row);
        s.setSeatNumber(num);
        s.setSeatCode(code);
        s.setSeatType(SeatType.REGULAR);
        s.setPriceMultiplier(BigDecimal.ONE);
        return seatRepository.save(s);
    }

    private ShowSeat createShowSeat(Show show, Seat seat, BigDecimal price) {
        ShowSeat ss = new ShowSeat();
        ss.setShow(show);
        ss.setSeat(seat);
        ss.setPrice(price);
        ss.setStatus(ShowSeatStatus.AVAILABLE);
        return showSeatRepository.save(ss);
    }

    @Test
    void createBooking_success_locksSeatsAndCalculatesTrustedTotal() {
        BookingResponseDTO response = bookingService.createBooking(
                customer1.getId(),
                new CreateBookingRequestDTO(show.getId(), List.of(showSeat1.getId(), showSeat2.getId()))
        );

        assertThat(response.status()).isEqualTo("PENDING");
        assertThat(response.totalAmount()).isEqualByComparingTo("500.00");
        assertThat(response.seats()).hasSize(2);

        ShowSeat updated1 = showSeatRepository.findById(showSeat1.getId()).orElseThrow();
        assertThat(updated1.getStatus()).isEqualTo(ShowSeatStatus.LOCKED);
    }

    @Test
    void createBooking_unavailableSeat_throwsSeatConflict() {
        bookingService.createBooking(customer1.getId(),
                new CreateBookingRequestDTO(show.getId(), List.of(showSeat1.getId())));

        assertThatThrownBy(() -> bookingService.createBooking(customer2.getId(),
                new CreateBookingRequestDTO(show.getId(), List.of(showSeat1.getId()))))
                .isInstanceOf(SeatConflictException.class);
    }

    @Test
    void createBooking_concurrentAttempts_onlyOneSucceeds() throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger(0);
        AtomicInteger failures = new AtomicInteger(0);

        Runnable task1 = () -> {
            ready.countDown();
            try {
                start.await();
                bookingService.createBooking(customer1.getId(),
                        new CreateBookingRequestDTO(show.getId(), List.of(showSeat1.getId())));
                successes.incrementAndGet();
            } catch (Exception e) {
                failures.incrementAndGet();
            }
        };

        Runnable task2 = () -> {
            ready.countDown();
            try {
                start.await();
                bookingService.createBooking(customer2.getId(),
                        new CreateBookingRequestDTO(show.getId(), List.of(showSeat1.getId())));
                successes.incrementAndGet();
            } catch (Exception e) {
                failures.incrementAndGet();
            }
        };

        Future<?> f1 = executor.submit(task1);
        Future<?> f2 = executor.submit(task2);
        ready.await(5, TimeUnit.SECONDS);
        start.countDown();
        f1.get(10, TimeUnit.SECONDS);
        f2.get(10, TimeUnit.SECONDS);
        executor.shutdown();

        assertThat(successes.get()).isEqualTo(1);
        assertThat(failures.get()).isEqualTo(1);
    }

    @Test
    void releaseExpiredReservations_marksExpiredAndFreesSeats() {
        BookingResponseDTO created = bookingService.createBooking(customer1.getId(),
                new CreateBookingRequestDTO(show.getId(), List.of(showSeat1.getId())));

        Booking booking = bookingRepository.findById(created.bookingId()).orElseThrow();
        booking.setExpiresAt(OffsetDateTime.now().minusMinutes(1));
        bookingRepository.save(booking);

        bookingService.releaseExpiredReservations();

        Booking expired = bookingRepository.findById(created.bookingId()).orElseThrow();
        assertThat(expired.getStatus()).isEqualTo(BookingStatus.EXPIRED);

        ShowSeat freed = showSeatRepository.findById(showSeat1.getId()).orElseThrow();
        assertThat(freed.getStatus()).isEqualTo(ShowSeatStatus.AVAILABLE);
    }

    @Test
    void cancelBooking_withinCutoffHours_rejectedForConfirmedBooking() {
        show.setShowTime(OffsetDateTime.now().plusMinutes(30));
        showRepository.save(show);

        BookingResponseDTO created = bookingService.createBooking(customer1.getId(),
                new CreateBookingRequestDTO(show.getId(), List.of(showSeat1.getId())));

        Booking booking = bookingRepository.findById(created.bookingId()).orElseThrow();
        booking.setStatus(BookingStatus.CONFIRMED);
        bookingRepository.save(booking);

        assertThatThrownBy(() -> bookingService.cancelBooking(customer1.getId(), created.bookingId(), "Changed mind"))
                .isInstanceOf(BookingException.class)
                .hasMessageContaining("hours before showtime");
    }
}
