package com.movieticket.booking.notification.service;

import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.booking.entity.BookingSeat;
import com.movieticket.booking.booking.repository.BookingRepository;
import com.movieticket.booking.config.AppProperties;
import com.movieticket.booking.notification.entity.NotificationLog;
import com.movieticket.booking.notification.entity.NotificationStatus;
import com.movieticket.booking.notification.entity.NotificationType;
import com.movieticket.booking.notification.event.BookingCancelledEvent;
import com.movieticket.booking.notification.event.BookingConfirmedEvent;
import com.movieticket.booking.notification.event.CustomerRegisteredEvent;
import com.movieticket.booking.notification.event.PaymentFailedEvent;
import com.movieticket.booking.notification.repository.NotificationLogRepository;
import com.movieticket.booking.payment.entity.Payment;
import com.movieticket.booking.payment.repository.PaymentRepository;
import com.movieticket.booking.pdf.service.PdfTicketService;
import com.movieticket.booking.ticket.entity.Ticket;
import com.movieticket.booking.ticket.repository.TicketRepository;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.stream.Collectors;

@Service
public class EmailNotificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);
    private static final DateTimeFormatter DATE_TIME_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a z").withZone(ZoneId.of("Asia/Kolkata"));

    private final JavaMailSender mailSender;
    private final AppProperties appProperties;
    private final BookingRepository bookingRepository;
    private final TicketRepository ticketRepository;
    private final PaymentRepository paymentRepository;
    private final PdfTicketService pdfTicketService;
    private final NotificationLogRepository notificationLogRepository;

    public EmailNotificationService(
            JavaMailSender mailSender,
            AppProperties appProperties,
            BookingRepository bookingRepository,
            TicketRepository ticketRepository,
            PaymentRepository paymentRepository,
            PdfTicketService pdfTicketService,
            NotificationLogRepository notificationLogRepository
    ) {
        this.mailSender = mailSender;
        this.appProperties = appProperties;
        this.bookingRepository = bookingRepository;
        this.ticketRepository = ticketRepository;
        this.paymentRepository = paymentRepository;
        this.pdfTicketService = pdfTicketService;
        this.notificationLogRepository = notificationLogRepository;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onCustomerRegistered(CustomerRegisteredEvent event) {
        String subject = "Welcome to Movie Ticket Booking!";
        String body = """
                <h2>Welcome, %s!</h2>
                <p>Your customer account has been created successfully.</p>
                <p>You can now browse movies, select theatres and seats, and book tickets online.</p>
                """.formatted(escapeHtml(event.name()));

        sendEmail(event.customerId(), null, NotificationType.WELCOME, event.email(), subject, body, null, null);
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onBookingConfirmed(BookingConfirmedEvent event) {
        sendBookingConfirmationEmail(event.bookingId());
    }

    public void sendBookingConfirmationEmail(Long bookingId) {
        Booking booking = bookingRepository.findDetailedById(bookingId).orElse(null);
        if (booking == null) {
            return;
        }
        Ticket ticket = ticketRepository.findByBookingId(booking.getId()).orElse(null);
        Payment payment = paymentRepository.findTopByBookingIdOrderByCreatedAtDesc(booking.getId()).orElse(null);

        byte[] pdfBytes = null;
        String attachmentName = null;
        if (ticket != null) {
            try {
                pdfBytes = pdfTicketService.generateTicketPdf(ticket, booking, payment);
                attachmentName = ticket.getTicketCode() + ".pdf";
            } catch (Exception ex) {
                log.error("Failed to generate PDF attachment for bookingId={}: {}", booking.getId(), ex.getMessage());
            }
        }

        String seats = booking.getSeats().stream().map(BookingSeat::getSeatCode).collect(Collectors.joining(", "));
        String subject = "Booking Confirmed: " + booking.getShow().getMovieTitle() + " (" + booking.getBookingReference() + ")";
        String body = """
                <h2>Booking Confirmed!</h2>
                <p>Hi %s,</p>
                <p>Your movie ticket booking is confirmed. Your PDF e-ticket is attached to this email.</p>
                <ul>
                    <li><strong>Booking Reference:</strong> %s</li>
                    <li><strong>Ticket ID:</strong> %s</li>
                    <li><strong>Movie:</strong> %s</li>
                    <li><strong>Theatre:</strong> %s (%s)</li>
                    <li><strong>Showtime:</strong> %s</li>
                    <li><strong>Seats:</strong> %s</li>
                    <li><strong>Amount Paid:</strong> %s %s</li>
                </ul>
                """.formatted(
                escapeHtml(booking.getCustomer().getName()),
                booking.getBookingReference(),
                ticket != null ? ticket.getTicketCode() : "-",
                escapeHtml(booking.getShow().getMovieTitle()),
                escapeHtml(booking.getShow().getScreen().getTheatre().getName()),
                escapeHtml(booking.getShow().getScreen().getName()),
                DATE_TIME_FMT.format(booking.getShow().getShowTime()),
                seats,
                booking.getCurrency(),
                booking.getTotalAmount()
        );

        sendEmail(
                booking.getCustomer().getId(),
                booking.getId(),
                NotificationType.BOOKING_CONFIRMATION,
                booking.getCustomer().getEmail(),
                subject,
                body,
                attachmentName,
                pdfBytes
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onBookingCancelled(BookingCancelledEvent event) {
        Booking booking = bookingRepository.findDetailedById(event.bookingId()).orElse(null);
        if (booking == null) {
            return;
        }
        String subject = "Booking Cancelled: " + booking.getBookingReference();
        String body = """
                <h2>Booking Cancelled</h2>
                <p>Hi %s,</p>
                <p>Your booking <strong>%s</strong> for <strong>%s</strong> has been cancelled.</p>
                <p>If your payment was captured, a refund has been initiated and will reflect according to your payment provider's timeline.</p>
                """.formatted(
                escapeHtml(booking.getCustomer().getName()),
                booking.getBookingReference(),
                escapeHtml(booking.getShow().getMovieTitle())
        );

        sendEmail(
                booking.getCustomer().getId(),
                booking.getId(),
                NotificationType.BOOKING_CANCELLATION,
                booking.getCustomer().getEmail(),
                subject,
                body,
                null,
                null
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onPaymentFailed(PaymentFailedEvent event) {
        Booking booking = bookingRepository.findDetailedById(event.bookingId()).orElse(null);
        if (booking == null) {
            return;
        }
        String subject = "Payment Failed for Booking " + booking.getBookingReference();
        String body = """
                <h2>Payment Failed</h2>
                <p>Hi %s,</p>
                <p>Unfortunately, the payment for booking <strong>%s</strong> (%s) did not succeed.</p>
                <p>Reason: %s</p>
                <p>Your reserved seats have been released. You may try booking again anytime.</p>
                """.formatted(
                escapeHtml(booking.getCustomer().getName()),
                booking.getBookingReference(),
                escapeHtml(booking.getShow().getMovieTitle()),
                escapeHtml(event.reason() != null ? event.reason() : "Gateway declined")
        );

        sendEmail(
                booking.getCustomer().getId(),
                booking.getId(),
                NotificationType.PAYMENT_FAILURE,
                booking.getCustomer().getEmail(),
                subject,
                body,
                null,
                null
        );
    }

    public void sendEmail(
            Long customerId,
            Long bookingId,
            NotificationType type,
            String recipient,
            String subject,
            String htmlBody,
            String attachmentFilename,
            byte[] attachmentBytes
    ) {
        NotificationLog logEntry = new NotificationLog();
        logEntry.setCustomerId(customerId);
        logEntry.setBookingId(bookingId);
        logEntry.setType(type);
        logEntry.setRecipientEmail(recipient);

        if (!appProperties.getMail().isEnabled()) {
            logEntry.setStatus(NotificationStatus.SKIPPED);
            notificationLogRepository.save(logEntry);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            boolean hasAttachment = attachmentBytes != null && attachmentBytes.length > 0 && attachmentFilename != null;
            MimeMessageHelper helper = new MimeMessageHelper(message, hasAttachment, StandardCharsets.UTF_8.name());
            helper.setFrom(appProperties.getMail().getFrom());
            helper.setTo(recipient);
            helper.setSubject(subject);
            helper.setText(htmlBody, true);

            if (hasAttachment) {
                helper.addAttachment(attachmentFilename, new ByteArrayResource(attachmentBytes), "application/pdf");
            }

            mailSender.send(message);
            logEntry.setStatus(NotificationStatus.SENT);
        } catch (Exception ex) {
            log.error("Failed to send {} email to {}: {}", type, recipient, ex.getMessage());
            logEntry.setStatus(NotificationStatus.FAILED);
            String msg = ex.getMessage();
            logEntry.setErrorMessage(msg != null && msg.length() > 480 ? msg.substring(0, 480) : msg);
        }
        notificationLogRepository.save(logEntry);
    }

    private String escapeHtml(String input) {
        if (input == null) {
            return "";
        }
        return input.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
