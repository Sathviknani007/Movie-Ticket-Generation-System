package com.movieticket.booking.pdf.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.booking.entity.BookingSeat;
import com.movieticket.booking.common.exception.AppException;
import com.movieticket.booking.config.AppProperties;
import com.movieticket.booking.payment.entity.Payment;
import com.movieticket.booking.qr.service.QrCodeService;
import com.movieticket.booking.show.entity.Show;
import com.movieticket.booking.ticket.entity.Ticket;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.stream.Collectors;

@Service
public class PdfTicketService {

    private static final DateTimeFormatter DATE_TIME_FMT =
            DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a z").withZone(ZoneId.of("Asia/Kolkata"));

    private final QrCodeService qrCodeService;
    private final AppProperties appProperties;

    public PdfTicketService(QrCodeService qrCodeService, AppProperties appProperties) {
        this.qrCodeService = qrCodeService;
        this.appProperties = appProperties;
    }

    public byte[] generateTicketPdf(Ticket ticket, Booking booking, Payment payment) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(document, out);
            document.open();

            Font brandFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, new Color(25, 42, 86));
            Font subBrandFont = FontFactory.getFont(FontFactory.HELVETICA, 10, Color.GRAY);
            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, Color.BLACK);
            Font labelFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.DARK_GRAY);
            Font valueFont = FontFactory.getFont(FontFactory.HELVETICA, 11, Color.BLACK);

            Paragraph header = new Paragraph("MOVIE TICKET CONFIRMATION", brandFont);
            header.setAlignment(Element.ALIGN_CENTER);
            document.add(header);

            Paragraph subHeader = new Paragraph("Official E-Ticket  |  Present QR Code at Entry", subBrandFont);
            subHeader.setAlignment(Element.ALIGN_CENTER);
            subHeader.setSpacingAfter(18f);
            document.add(subHeader);

            Show show = booking.getShow();
            String seatsText = booking.getSeats().stream()
                    .map(BookingSeat::getSeatCode)
                    .collect(Collectors.joining(", "));

            PdfPTable table = new PdfPTable(2);
            table.setWidthPercentage(100);
            table.setWidths(new float[]{1.2f, 2.3f});
            table.setSpacingAfter(16f);

            addRow(table, "Ticket ID", ticket.getTicketCode(), labelFont, titleFont);
            addRow(table, "Booking Reference", booking.getBookingReference(), labelFont, valueFont);
            addRow(table, "Customer Name", booking.getCustomer().getName(), labelFont, valueFont);
            addRow(table, "Movie", show.getMovieTitle() + " (" + show.getLanguage() + ")", labelFont, titleFont);
            addRow(table, "Theatre", show.getScreen().getTheatre().getName() + ", " + show.getScreen().getTheatre().getCity(), labelFont, valueFont);
            addRow(table, "Screen", show.getScreen().getName(), labelFont, valueFont);
            addRow(table, "Show Date & Time", DATE_TIME_FMT.format(show.getShowTime()), labelFont, valueFont);
            addRow(table, "Selected Seats", seatsText, labelFont, valueFont);
            addRow(table, "Booking Date", DATE_TIME_FMT.format(booking.getCreatedAt()), labelFont, valueFont);
            addRow(table, "Payment Status", payment != null ? payment.getStatus().name() : "SUCCESS", labelFont, valueFont);
            addRow(table, "Amount Paid", booking.getCurrency() + " " + booking.getTotalAmount(), labelFont, valueFont);

            document.add(table);

            String verifyUrl = appProperties.getFrontendOrigin() + "/tickets/verify/" + ticket.getVerificationToken();
            byte[] qrBytes = qrCodeService.generateQrCodePng(verifyUrl, 200, 200);
            Image qrImage = Image.getInstance(qrBytes);
            qrImage.setAlignment(Element.ALIGN_CENTER);
            qrImage.scaleToFit(160, 160);
            document.add(qrImage);

            Paragraph verifyNote = new Paragraph("Scan QR to verify ticket authenticity", subBrandFont);
            verifyNote.setAlignment(Element.ALIGN_CENTER);
            verifyNote.setSpacingBefore(6f);
            document.add(verifyNote);

            document.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new AppException(HttpStatus.INTERNAL_SERVER_ERROR, "PDF_GENERATION_FAILED",
                    "Failed to generate PDF ticket", ex);
        }
    }

    private void addRow(PdfPTable table, String label, String value, Font labelFont, Font valueFont) {
        PdfPCell labelCell = new PdfPCell(new Phrase(label, labelFont));
        labelCell.setPadding(8f);
        labelCell.setBackgroundColor(new Color(245, 247, 250));
        labelCell.setBorderColor(new Color(220, 224, 230));
        table.addCell(labelCell);

        PdfPCell valueCell = new PdfPCell(new Phrase(value != null ? value : "-", valueFont));
        valueCell.setPadding(8f);
        valueCell.setBorderColor(new Color(220, 224, 230));
        table.addCell(valueCell);
    }
}
