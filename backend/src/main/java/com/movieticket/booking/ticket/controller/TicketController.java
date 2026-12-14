package com.movieticket.booking.ticket.controller;

import com.movieticket.booking.common.response.ApiResponse;
import com.movieticket.booking.security.SecurityUtils;
import com.movieticket.booking.ticket.dto.TicketResponseDTO;
import com.movieticket.booking.ticket.dto.TicketVerificationDTO;
import com.movieticket.booking.ticket.service.TicketService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/tickets")
@Tag(name = "Tickets", description = "Ticket retrieval, PDF download, and QR verification endpoints")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping("/{ticketId}")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Get ticket details and QR code for the authenticated customer")
    public ResponseEntity<ApiResponse<TicketResponseDTO>> getTicket(@PathVariable Long ticketId) {
        return ResponseEntity.ok(ApiResponse.ok(ticketService.getTicket(SecurityUtils.getCurrentCustomerId(), ticketId)));
    }

    @GetMapping("/{ticketId}/pdf")
    @SecurityRequirement(name = "cookieAuth")
    @Operation(summary = "Download PDF ticket for a confirmed booking")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long ticketId) {
        TicketService.PdfDownloadResult result =
                ticketService.downloadTicketPdf(SecurityUtils.getCurrentCustomerId(), ticketId);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(ContentDisposition.attachment().filename(result.filename()).build());
        headers.setContentLength(result.pdfBytes().length);

        return ResponseEntity.ok().headers(headers).body(result.pdfBytes());
    }

    @GetMapping("/verify/{token}")
    @Operation(summary = "Verify ticket validity by QR verification token")
    public ResponseEntity<ApiResponse<TicketVerificationDTO>> verifyTicket(@PathVariable String token) {
        return ResponseEntity.ok(ApiResponse.ok("Ticket is valid", ticketService.verifyTicketByToken(token)));
    }
}
