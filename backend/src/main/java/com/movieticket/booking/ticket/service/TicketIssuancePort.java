package com.movieticket.booking.ticket.service;

import com.movieticket.booking.booking.entity.Booking;
import com.movieticket.booking.ticket.entity.Ticket;

public interface TicketIssuancePort {
    Ticket issueTicketForBooking(Booking booking);
}
