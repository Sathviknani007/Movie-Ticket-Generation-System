import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  Film,
  Home,
  MapPin,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { ticketService } from '../../services/ticketService';
import { extractApiError } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { Ticket } from '../../types';
import { formatCurrency, formatShowDate, formatShowTime } from '../../utils/format';
import { Skeleton } from '../../components/common/Skeleton';
import { ErrorState } from '../../components/common/States';
import { Spinner } from '../../components/common/Spinner';

function resolveQrImageSrc(ticket: Ticket): string | null {
  if (ticket.qrCodeUrl) return ticket.qrCodeUrl;
  if (ticket.qrCodeImageBase64) {
    if (ticket.qrCodeImageBase64.startsWith('data:')) {
      return ticket.qrCodeImageBase64;
    }
    return `data:image/png;base64,${ticket.qrCodeImageBase64}`;
  }
  return null;
}

export function DigitalTicketPage() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const { showToast } = useToast();

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const loadTicket = useCallback(async () => {
    if (!ticketId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await ticketService.getTicketById(ticketId);
      setTicket(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to load digital ticket.').message);
    } finally {
      setIsLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  const handleDownloadPdf = async () => {
    if (!ticket) return;
    setIsDownloading(true);
    try {
      await ticketService.downloadTicketPdf(
        ticket.id,
        `CineVault-Ticket-${ticket.ticketCode || ticket.id}.pdf`,
      );
      showToast('PDF ticket downloaded successfully.', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to download PDF ticket.').message, 'error');
    } finally {
      setIsDownloading(false);
    }
  };

  const qrSrc = ticket ? resolveQrImageSrc(ticket) : null;

  return (
    <MainLayout>
      <div className="cinema-container max-w-2xl space-y-6 py-8">
        <div>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-cinema-muted hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Bookings
          </Link>
        </div>

        {isLoading ? (
          <Skeleton className="h-[520px] w-full rounded-3xl" />
        ) : error || !ticket ? (
          <ErrorState
            title="Ticket unavailable"
            message={error || 'Unable to retrieve this ticket.'}
            onRetry={() => void loadTicket()}
          />
        ) : (
          <div className="cinema-card overflow-hidden">
            {/* Top Ticket Banner */}
            <div className="flex flex-col gap-5 border-b border-dashed border-zinc-700 bg-cinema-elevated/80 p-6 sm:flex-row sm:items-center">
              <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-cinema-border bg-cinema-surface">
                {ticket.moviePosterUrl ? (
                  <img
                    src={ticket.moviePosterUrl}
                    alt={ticket.movieTitle}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-zinc-600">
                    <Film className="h-7 w-7" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-cinema-accent/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cinema-accent">
                    {ticket.bookingStatus}
                  </span>
                  {ticket.language && (
                    <span className="rounded-full border border-cinema-border px-2.5 py-0.5 text-[11px] text-zinc-300">
                      {ticket.language}
                      {ticket.format ? ` · ${ticket.format}` : ''}
                    </span>
                  )}
                </div>
                <h1 className="text-2xl font-extrabold text-white">{ticket.movieTitle}</h1>
                <p className="flex items-start gap-1.5 text-xs text-cinema-muted">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cinema-accent" />
                  <span>
                    {ticket.theatreName} — {ticket.theatreAddress}
                  </span>
                </p>
              </div>
            </div>

            {/* Ticket Details & QR Code */}
            <div className="grid gap-6 p-6 sm:grid-cols-12 sm:items-center">
              <div className="space-y-4 sm:col-span-7">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-cinema-muted">Date</p>
                    <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-white">
                      <Calendar className="h-3.5 w-3.5 text-cinema-accent" />
                      {formatShowDate(ticket.showDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-cinema-muted">Showtime</p>
                    <p className="mt-0.5 flex items-center gap-1.5 font-semibold text-white">
                      <Clock className="h-3.5 w-3.5 text-cinema-accent" />
                      {formatShowTime(ticket.startTime)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-cinema-muted">Screen</p>
                    <p className="mt-0.5 font-semibold text-white">{ticket.screenName}</p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-cinema-muted">Seats</p>
                    <p className="mt-0.5 font-mono font-bold text-white">
                      {ticket.seatNumbers.join(', ')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-cinema-muted">Ticket ID</p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-zinc-200">
                      {ticket.ticketCode || ticket.id}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-cinema-muted">
                      Amount Paid
                    </p>
                    <p className="mt-0.5 font-bold text-white">
                      {formatCurrency(ticket.amountPaid, ticket.currency)}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-cinema-border bg-cinema-elevated px-3.5 py-2.5 text-xs text-cinema-muted">
                  Booking Reference:{' '}
                  <span className="font-mono font-semibold text-zinc-200">
                    {ticket.bookingReference || ticket.bookingId}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center rounded-2xl border border-cinema-border bg-cinema-elevated p-4 text-center sm:col-span-5">
                {qrSrc ? (
                  <img
                    src={qrSrc}
                    alt={`Entry QR code for ticket ${ticket.ticketCode || ticket.id}`}
                    className="h-44 w-44 rounded-xl bg-white p-2 object-contain"
                  />
                ) : (
                  <div className="flex h-44 w-44 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-cinema-surface p-4 text-cinema-muted">
                    <QrCode className="h-10 w-10 text-zinc-500" />
                    <span className="text-xs">
                      QR image not provided by backend yet.
                    </span>
                  </div>
                )}
                <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Present at cinema entry
                </p>
                {ticket.verificationToken && (
                  <Link
                    to={`/verify/${encodeURIComponent(ticket.verificationToken)}`}
                    className="mt-1.5 text-[11px] font-medium text-cinema-accent hover:underline"
                  >
                    Open verification page
                  </Link>
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center gap-3 border-t border-cinema-border bg-cinema-surface px-6 py-4">
              <button
                type="button"
                disabled={isDownloading}
                onClick={() => void handleDownloadPdf()}
                className="cinema-btn-primary flex-1 sm:flex-none"
              >
                {isDownloading ? (
                  <>
                    <Spinner className="h-4 w-4 text-white" />
                    Downloading PDF...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    Download PDF Ticket
                  </>
                )}
              </button>
              <Link to={`/bookings/${ticket.bookingId}`} className="cinema-btn-secondary">
                View Booking Details
              </Link>
              <Link to="/" className="cinema-btn-ghost">
                <Home className="h-4 w-4" />
                Return Home
              </Link>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
