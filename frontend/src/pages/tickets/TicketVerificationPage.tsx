import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Film,
  Home,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { ticketService } from '../../services/ticketService';
import { extractApiError } from '../../services/api';
import type { TicketVerificationResult, TicketVerificationState } from '../../types';
import { formatShowDate, formatShowTime } from '../../utils/format';
import { Skeleton } from '../../components/common/Skeleton';
import { ErrorState } from '../../components/common/States';

const STATE_CONFIG: Record<
  TicketVerificationState,
  { title: string; badgeClass: string; icon: React.ReactNode }
> = {
  VALID: {
    title: 'Valid Ticket',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    icon: <CheckCircle2 className="h-8 w-8 text-emerald-400" />,
  },
  CANCELLED: {
    title: 'Cancelled Ticket',
    badgeClass: 'border-red-500/40 bg-red-500/15 text-red-300',
    icon: <Ban className="h-8 w-8 text-red-400" />,
  },
  REFUNDED: {
    title: 'Refunded Ticket',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    icon: <AlertTriangle className="h-8 w-8 text-amber-400" />,
  },
  EXPIRED: {
    title: 'Expired Ticket',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    icon: <Clock className="h-8 w-8 text-amber-400" />,
  },
  USED: {
    title: 'Already Used',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    icon: <ShieldAlert className="h-8 w-8 text-amber-400" />,
  },
  INVALID: {
    title: 'Invalid Ticket',
    badgeClass: 'border-red-500/40 bg-red-500/15 text-red-300',
    icon: <XCircle className="h-8 w-8 text-red-400" />,
  },
};

export function TicketVerificationPage() {
  const { token } = useParams<{ token: string }>();
  const [result, setResult] = useState<TicketVerificationResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const verify = useCallback(async () => {
    if (!token) {
      setError('Missing verification token.');
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const res = await ticketService.verifyTicket(token);
      setResult(res);
    } catch (err) {
      setError(extractApiError(err, 'Unable to verify this ticket token.').message);
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void verify();
  }, [verify]);

  const statusKey: TicketVerificationState = result?.status || (result?.valid ? 'VALID' : 'INVALID');
  const config = STATE_CONFIG[statusKey] || STATE_CONFIG.INVALID;

  return (
    <div className="min-h-screen bg-cinema-bg text-cinema-text">
      <header className="border-b border-cinema-border bg-cinema-surface/80 py-4">
        <div className="cinema-container flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cinema-accent">
              <Film className="h-4 w-4 text-white" />
            </div>
            <span className="text-lg font-extrabold text-white">CineVault Verification</span>
          </Link>
          <Link to="/" className="cinema-btn-ghost text-xs">
            <Home className="h-4 w-4" />
            Home
          </Link>
        </div>
      </header>

      <main className="cinema-container max-w-xl py-12">
        {isLoading ? (
          <Skeleton className="h-80 w-full rounded-3xl" />
        ) : error ? (
          <ErrorState
            title="Verification failed"
            message={error}
            onRetry={() => void verify()}
          />
        ) : result ? (
          <div className="cinema-card space-y-6 p-6 sm:p-8">
            <div className="flex flex-col items-center text-center">
              <div
                className={`mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border ${config.badgeClass}`}
              >
                {config.icon}
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${config.badgeClass}`}
              >
                {result.status}
              </span>
              <h1 className="mt-3 text-2xl font-extrabold text-white">{config.title}</h1>
              <p className="mt-1.5 text-sm text-cinema-muted">{result.message}</p>
            </div>

            {result.ticket && (
              <div className="space-y-3 rounded-2xl border border-cinema-border bg-cinema-elevated p-5 text-sm">
                {result.ticket.ticketCode && (
                  <div className="flex justify-between gap-2">
                    <span className="text-cinema-muted">Ticket Code</span>
                    <span className="font-mono font-semibold text-white">
                      {result.ticket.ticketCode}
                    </span>
                  </div>
                )}
                {result.ticket.movieTitle && (
                  <div className="flex justify-between gap-2">
                    <span className="text-cinema-muted">Movie</span>
                    <span className="font-semibold text-white">{result.ticket.movieTitle}</span>
                  </div>
                )}
                {result.ticket.theatreName && (
                  <div className="flex justify-between gap-2">
                    <span className="text-cinema-muted">Theatre</span>
                    <span className="text-right text-white">
                      {result.ticket.theatreName}
                      {result.ticket.screenName ? ` · ${result.ticket.screenName}` : ''}
                    </span>
                  </div>
                )}
                {result.ticket.showDate && (
                  <div className="flex justify-between gap-2">
                    <span className="text-cinema-muted">Showtime</span>
                    <span className="text-white">
                      {formatShowDate(result.ticket.showDate)}
                      {result.ticket.startTime
                        ? ` · ${formatShowTime(result.ticket.startTime)}`
                        : ''}
                    </span>
                  </div>
                )}
                {result.ticket.seatNumbers && result.ticket.seatNumbers.length > 0 && (
                  <div className="flex justify-between gap-2">
                    <span className="text-cinema-muted">Seats</span>
                    <span className="font-mono font-bold text-white">
                      {result.ticket.seatNumbers.join(', ')}
                    </span>
                  </div>
                )}
                {result.ticket.bookingStatus && (
                  <div className="flex justify-between gap-2">
                    <span className="text-cinema-muted">Booking Status</span>
                    <span className="font-semibold text-white">
                      {result.ticket.bookingStatus}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-center">
              <button type="button" onClick={() => void verify()} className="cinema-btn-secondary">
                <RefreshCw className="h-4 w-4" />
                Re-verify Token
              </button>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
