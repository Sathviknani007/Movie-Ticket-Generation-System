import api, { unwrapData } from './api';
import type { ApiEnvelope, Ticket, TicketVerificationResult } from '../types';

export const ticketService = {
  async getTicketById(ticketId: string): Promise<Ticket> {
    const response = await api.get<Ticket | ApiEnvelope<Ticket>>(`/tickets/${ticketId}`);
    return unwrapData(response.data);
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
    const response = await api.get<
      TicketVerificationResult | ApiEnvelope<TicketVerificationResult>
    >(`/tickets/verify/${encodeURIComponent(token)}`);
    return unwrapData(response.data);
  },
};
