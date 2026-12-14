import axios from 'axios';
import api, { unwrapData } from './api';
import { extractLocalDate } from './showService';
import type {
  ApiEnvelope,
  Ticket,
  TicketVerificationResult,
  TicketVerificationState,
} from '../types';

interface BackendTicketDTO {
  id?: string | number;
  ticketId?: string | number;
  ticketCode: string;
  status?: string;
  bookingStatus?: string;
  verificationUrl?: string;
  verificationToken?: string;
  qrCodeBase64?: string;
  qrCodeImageBase64?: string;
  qrCodeUrl?: string;
  issuedAt: string;
  bookingId: string | number;
  bookingReference?: string;
  movieTitle: string;
  moviePosterUrl?: string;
  certification?: string;
  language?: string;
  format?: string;
  theatreName: string;
  theatreAddress?: string;
  city?: string;
  screenName: string;
  showDate?: string;
  startTime?: string;
  showTime?: string;
  seats?: string[];
  seatNumbers?: string[];
  amountPaid: number;
  currency?: string;
  paymentStatus?: Ticket['paymentStatus'];
}

interface BackendTicketVerificationDTO {
  valid: boolean;
  status?: TicketVerificationState;
  ticketStatus?: TicketVerificationState;
  message?: string;
  ticketCode?: string;
  bookingReference?: string;
  bookingStatus?: string;
  movieTitle?: string;
  theatreName?: string;
  city?: string;
  screenName?: string;
  showTime?: string;
  seats?: string[];
  seatNumbers?: string[];
  customerName?: string;
  issuedAt?: string;
  ticket?: Partial<Ticket>;
}

function extractTokenFromUrl(url?: string): string | undefined {
  if (!url) return undefined;
  const parts = url.split('/').filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : undefined;
}

function mapTicket(raw: BackendTicketDTO): Ticket {
  const rawTime = raw.startTime ?? raw.showTime ?? '';
  return {
    id: String(raw.id ?? raw.ticketId ?? ''),
    ticketCode: raw.ticketCode,
    bookingId: String(raw.bookingId),
    bookingReference: raw.bookingReference,
    movieTitle: raw.movieTitle,
    moviePosterUrl: raw.moviePosterUrl,
    certification: raw.certification,
    language: raw.language,
    format: raw.format,
    theatreName: raw.theatreName,
    theatreAddress: raw.theatreAddress ?? raw.city ?? '',
    screenName: raw.screenName,
    showDate: raw.showDate ?? extractLocalDate(rawTime),
    startTime: rawTime,
    seatNumbers: raw.seatNumbers ?? raw.seats ?? [],
    amountPaid: Number(raw.amountPaid ?? 0),
    currency: raw.currency ?? 'INR',
    bookingStatus: (raw.bookingStatus ?? raw.status ?? 'CONFIRMED') as Ticket['bookingStatus'],
    paymentStatus: raw.paymentStatus,
    qrCodeImageBase64: raw.qrCodeImageBase64 ?? raw.qrCodeBase64,
    qrCodeUrl: raw.qrCodeUrl,
    verificationToken: raw.verificationToken ?? extractTokenFromUrl(raw.verificationUrl),
    verificationUrl: raw.verificationUrl,
    issuedAt: raw.issuedAt,
  };
}

export const ticketService = {
  async getTicketById(ticketId: string): Promise<Ticket> {
    const response = await api.get<BackendTicketDTO | ApiEnvelope<BackendTicketDTO>>(
      `/tickets/${ticketId}`,
    );
    return mapTicket(unwrapData(response.data));
  },

  async downloadTicketPdf(ticketId: string, filename?: string): Promise<void> {
    const response = await api.get<Blob>(`/tickets/${ticketId}/pdf`, {
      responseType: 'blob',
    });

    const contentDisposition = response.headers['content-disposition'] as string | undefined;
    let resolvedFilename = filename || `ticket-${ticketId}.pdf`;
    if (contentDisposition) {
      const match = /filename\*?=(?:UTF-8'')?["']?([^"';]+)["']?/i.exec(contentDisposition);
      if (match?.[1]) {
        resolvedFilename = decodeURIComponent(match[1]);
      }
    }

    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = resolvedFilename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  async verifyTicket(token: string): Promise<TicketVerificationResult> {
    try {
      const response = await api.get<
        BackendTicketVerificationDTO | ApiEnvelope<BackendTicketVerificationDTO>
      >(`/tickets/verify/${encodeURIComponent(token)}`);
      const raw = unwrapData(response.data);
      const status: TicketVerificationState =
        raw.status ?? raw.ticketStatus ?? (raw.valid ? 'VALID' : 'INVALID');
      const rawTime = raw.showTime ?? '';

      return {
        valid: raw.valid,
        status,
        message: raw.message || (raw.valid ? 'Ticket is valid for entry.' : 'Ticket is invalid.'),
        ticket: raw.ticket ?? {
          ticketCode: raw.ticketCode,
          bookingReference: raw.bookingReference,
          bookingStatus: raw.bookingStatus as Ticket['bookingStatus'],
          movieTitle: raw.movieTitle,
          theatreName: raw.theatreName,
          theatreAddress: raw.city,
          screenName: raw.screenName,
          showDate: extractLocalDate(rawTime),
          startTime: rawTime,
          seatNumbers: raw.seatNumbers ?? raw.seats,
          issuedAt: raw.issuedAt,
        },
      };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        const errData = error.response.data as { errorCode?: string; message?: string } | undefined;
        if (error.response.status === 409) {
          const msg = errData?.message || 'Ticket is cancelled or refunded.';
          const isRefunded = /refund/i.test(msg);
          return {
            valid: false,
            status: isRefunded ? 'REFUNDED' : 'CANCELLED',
            message: msg,
          };
        }
        if (error.response.status === 404) {
          return {
            valid: false,
            status: 'INVALID',
            message: errData?.message || 'Unknown or invalid ticket verification token.',
          };
        }
      }
      throw error;
    }
  },
};
