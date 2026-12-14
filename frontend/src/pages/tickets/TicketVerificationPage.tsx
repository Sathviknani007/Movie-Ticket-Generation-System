import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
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
import { CinematixWordmark } from '../../components/layout/Navbar';

const STATE_CONFIG: Record<
  TicketVerificationState,
  { title: string; badgeClass: string; icon: React.ReactNode }
> = {
  VALID: {
    title: 'Valid Ticket',
    badgeClass: 'border-[rgba(54,201,143,0.4)] bg-[rgba(54,201,143,0.12)] text-cx-success',
    icon: <CheckCircle2 className="h-7 w-7 text-cx-success" />,
  },
  CANCELLED: {
    title: 'Cancelled Ticket',
    badgeClass: 'border-[rgba(240,106,117,0.4)] bg-[rgba(240,106,117,0.12)] text-cx-error',
    icon: <Ban className="h-7 w-7 text-cx-error" />,
  },
  REFUNDED: {
    title: 'Refunded Ticket',
    badgeClass: 'border-[rgba(243,182,77,0.4)] bg-[rgba(243,182,77,0.12)] text-cx-warning',
    icon: <AlertTriangle className="h-7 w-7 text-cx-warning" />,
  },
  EXPIRED: {
    title: 'Expired Ticket',
    badgeClass: 'border-[rgba(243,182,77,0.4)] bg-[rgba(243,182,77,0.12)] text-cx-warning',
    icon: <Clock className="h-7 w-7 text-cx-warning" />,
  },
  USED: {
    title: 'Already Used',
    badgeClass: 'border-[rgba(243,182,77,0.4)] bg-[rgba(243,182,77,0.12)] text-cx-warning',
    icon: <ShieldAlert className="h-7 w-7 text-cx-warning" />,
  },
  INVALID: {
    title: 'Invalid Ticket',
    badgeClass: 'border-[rgba(240,106,117,0.4)] bg-[rgba(240,106,117,0.12)] text-cx-error',
    icon: <XCircle className="h-7 w-7 text-cx-error" />,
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

  const statusKey: TicketVerificationState =
    result?.status || (result?.valid ? 'VALID' : 'INVALID');
  const config = STATE_CONFIG[statusKey] || STATE_CONFIG.INVALID;

  return (
    <div className="cinematix-stage md:p-5 lg:p-9">
      <div className="cinematix-blue-frame mx-auto min-h-screen w-full max-w-[1040px] md:min-h-[calc(100vh-2.5rem)] md:rounded-[28px] md:p-4 lg:min-h-[calc(100vh-4.5rem)] lg:rounded-[32px] lg:p-7">
        <div className="cinematix-app-shell flex min-h-screen flex-col md:min-h-[calc(100vh-4.5rem)] md:rounded-[22px] lg:min-h-[calc(100vh-8rem)] lg:rounded-[26px]">
          <header className="flex items-center justify-between border-b border-[rgba(255,255,255,0.07)] px-6 py-4">
            <CinematixWordmark />
            <Link to="/" className="cinema-btn-ghost text-xs">
              <Home className="h-3.5 w-3.5" />
              Home
            </Link>
          </header>

          <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-4 py-12">
            {isLoading ? (
              <Skeleton className="h-80 w-full" />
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
                    className={`mb-4 flex h-14 w-14 items-center justify-center rounded-full border ${config.badgeClass}`}
                  >
                    {config.icon}
                  </div>
                  <span
                    className={`rounded-full border px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${config.badgeClass}`}
                  >
                    {result.status}
                  </span>
                  <h1 className="mt-3 font-heading text-2xl font-bold text-cx-text">
                    {config.title}
                  </h1>
                  <p className="mt-1.5 text-xs text-cx-secondary">{result.message}</p>
                </div>

                {result.ticket && (
                  <div className="space-y-3 rounded-xl border border-[rgba(120,170,220,0.16)] bg-cx-app p-5 text-xs">
                    {result.ticket.ticketCode && (
                      <div className="flex justify-between gap-2">
                        <span className="cx-label text-[10px]">Ticket Code</span>
                        <span className="font-mono font-semibold text-cx-text">
                          {result.ticket.ticketCode}
                        </span>
                      </div>
                    )}
                    {result.ticket.movieTitle && (
                      <div className="flex justify-between gap-2">
                        <span className="cx-label text-[10px]">Movie</span>
                        <span className="font-semibold text-cx-text">
                          {result.ticket.movieTitle}
                        </span>
                      </div>
                    )}
                    {result.ticket.theatreName && (
                      <div className="flex justify-between gap-2">
                        <span className="cx-label text-[10px]">Theatre</span>
                        <span className="text-right text-cx-text">
                          {result.ticket.theatreName}
                          {result.ticket.screenName ? ` · ${result.ticket.screenName}` : ''}
                        </span>
                      </div>
                    )}
                    {result.ticket.showDate && (
                      <div className="flex justify-between gap-2">
                        <span className="cx-label text-[10px]">Showtime</span>
                        <span className="font-mono text-cx-text">
                          {formatShowDate(result.ticket.showDate)}
                          {result.ticket.startTime
                            ? ` · ${formatShowTime(result.ticket.startTime)}`
                            : ''}
                        </span>
                      </div>
                    )}
                    {result.ticket.seatNumbers && result.ticket.seatNumbers.length > 0 && (
                      <div className="flex justify-between gap-2">
                        <span className="cx-label text-[10px]">Seats</span>
                        <span className="font-mono font-bold text-cx-blue-soft">
                          {result.ticket.seatNumbers.join(', ')}
                        </span>
                      </div>
                    )}
                    {result.ticket.bookingStatus && (
                      <div className="flex justify-between gap-2">
                        <span className="cx-label text-[10px]">Booking Status</span>
                        <span className="font-mono text-cx-text">
                          {result.ticket.bookingStatus}
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => void verify()}
                    className="cinema-btn-secondary"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Re-verify Token
                  </button>
                </div>
              </div>
            ) : null}
          </main>
        </div>
      </div>
    </div>
  );
}
