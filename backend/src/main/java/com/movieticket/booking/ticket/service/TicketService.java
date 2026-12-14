package com.movieticket.booking.ticket.service;

import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.booking.entity.BookingSeat;
import com.movieticket.booking.booking.entity.BookingStatus;
import com.movieticket.booking.common.exception.AppException;
import com.movieticket.booking.common.exception.ResourceNotFoundException;
import com.movieticket.booking.common.exception.UnauthorizedAccessException;
import com.movieticket.booking.config.AppProperties;
import com.movieticket.booking.payment.entity.Payment;
import com.movieticket.booking.payment.entity.PaymentStatus;
import com.movieticket.booking.payment.repository.PaymentRepository;
import com.movieticket.booking.pdf.service.PdfTicketService;
import com.movieticket.booking.qr.service.QrCodeService;
import com.movieticket.booking.show.entity.Show;
import com.movieticket.booking.ticket.dto.TicketResponseDTO;
import com.movieticket.booking.ticket.dto.TicketVerificationDTO;
import com.movieticket.booking.ticket.entity.Ticket;
import com.movieticket.booking.ticket.entity.TicketStatus;
import com.movieticket.booking.ticket.repository.TicketRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class TicketService implements TicketIssuancePort {

    private final TicketRepository ticketRepository;
    private final PaymentRepository paymentRepository;
    private final QrCodeService qrCodeService;
    private final PdfTicketService pdfTicketService;
    private final AppProperties appProperties;
    private final SecureRandom secureRandom = new SecureRandom();

    public TicketService(
            TicketRepository ticketRepository,
            PaymentRepository paymentRepository,
            QrCodeService qrCodeService,
            PdfTicketService pdfTicketService,
            AppProperties appProperties
    ) {
        this.ticketRepository = ticketRepository;
        this.paymentRepository = paymentRepository;
        this.qrCodeService = qrCodeService;
        this.pdfTicketService = pdfTicketService;
        this.appProperties = appProperties;
    }

    @Override
    @Transactional
    public Ticket issueTicketForBooking(Booking booking) {
        return ticketRepository.findByBookingId(booking.getId())
                .orElseGet(() -> {
                    Ticket ticket = new Ticket();
                    ticket.setTicketCode("TKT-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase());
                    ticket.setBooking(booking);
                    ticket.setCustomer(booking.getCustomer());
                    ticket.setVerificationToken(generateVerificationToken());
                    ticket.setStatus(TicketStatus.VALID);
                    return ticketRepository.save(ticket);
                });
    }

    @Transactional(readOnly = true)
    public TicketResponseDTO getTicket(Long customerId, Long ticketId) {
        Ticket ticket = ticketRepository.findDetailedById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        if (!ticket.getCustomer().getId().equals(customerId)) {
            throw new UnauthorizedAccessException("You do not have permission to view this ticket");
        }

        Booking booking = ticket.getBooking();
        Show show = booking.getShow();
        String verifyUrl = appProperties.getFrontendOrigin() + "/tickets/verify/" + ticket.getVerificationToken();
        byte[] qrPng = qrCodeService.generateQrCodePng(verifyUrl, 240, 240);
        String qrBase64 = Base64.getEncoder().encodeToString(qrPng);

        List<String> seats = booking.getSeats().stream().map(BookingSeat::getSeatCode).toList();

        return new TicketResponseDTO(
                ticket.getId(),
                ticket.getTicketCode(),
                ticket.getStatus().name(),
                verifyUrl,
                qrBase64,
                ticket.getIssuedAt(),
                booking.getId(),
                booking.getBookingReference(),
                show.getMovieTitle(),
                show.getScreen().getTheatre().getName(),
                show.getScreen().getTheatre().getCity(),
                show.getScreen().getName(),
                show.getShowTime(),
                seats,
                booking.getTotalAmount(),
                booking.getCurrency(),
                ticket.getCustomer().getName()
        );
    }

    @Transactional(readOnly = true)
    public PdfDownloadResult downloadTicketPdf(Long customerId, Long ticketId) {
        Ticket ticket = ticketRepository.findDetailedById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found"));

        if (!ticket.getCustomer().getId().equals(customerId)) {
            throw new UnauthorizedAccessException("You do not have permission to download this ticket");
        }

        Booking booking = ticket.getBooking();
        if (booking.getStatus() != BookingStatus.CONFIRMED || ticket.getStatus() != TicketStatus.VALID) {
            throw new AppException(HttpStatus.CONFLICT, "TICKET_NOT_ACTIVE",
                    "PDF ticket is only available for active confirmed bookings");
        }

        Payment payment = paymentRepository.findTopByBookingIdOrderByCreatedAtDesc(booking.getId()).orElse(null);
        byte[] pdfBytes = pdfTicketService.generateTicketPdf(ticket, booking, payment);
        return new PdfDownloadResult(ticket.getTicketCode() + ".pdf", pdfBytes);
    }

    @Transactional(readOnly = true)
    public TicketVerificationDTO verifyTicketByToken(String token) {
        Ticket ticket = ticketRepository.findDetailedByVerificationToken(token)
                .orElseThrow(() -> new ResourceNotFoundException("Invalid or unknown ticket verification token"));

        Booking booking = ticket.getBooking();
        Payment payment = paymentRepository.findTopByBookingIdOrderByCreatedAtDesc(booking.getId()).orElse(null);

        boolean isRefunded = payment != null && payment.getStatus() == PaymentStatus.REFUNDED;

        if (ticket.getStatus() != TicketStatus.VALID || booking.getStatus() != BookingStatus.CONFIRMED || isRefunded) {
            throw new AppException(HttpStatus.CONFLICT, "TICKET_INVALID",
                    "This ticket is cancelled, refunded, or no longer valid");
        }

        Show show = booking.getShow();
        List<String> seats = booking.getSeats().stream().map(BookingSeat::getSeatCode).toList();

        return new TicketVerificationDTO(
                true,
                ticket.getTicketCode(),
                ticket.getStatus().name(),
                booking.getBookingReference(),
                booking.getStatus().name(),
                show.getMovieTitle(),
                show.getScreen().getTheatre().getName(),
                show.getScreen().getTheatre().getCity(),
                show.getScreen().getName(),
                show.getShowTime(),
                seats,
                ticket.getCustomer().getName(),
                ticket.getIssuedAt()
        );
    }

    private String generateVerificationToken() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    public record PdfDownloadResult(String filename, byte[] pdfBytes) {}
}
