import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Building,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Film,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { bookingService } from '../../services/bookingService';
import { paymentService } from '../../services/paymentService';
import { extractApiError } from '../../services/api';
import { useBookingContext } from '../../context/BookingContext';
import { useToast } from '../../context/ToastContext';
import type {
  Booking,
  BookingStatus,
  InitiatePaymentResponse,
  MockPaymentMethod,
} from '../../types';
import { formatCurrency, formatShowDate, formatShowTime } from '../../utils/format';
import { Skeleton } from '../../components/common/Skeleton';
import { EmptyState, ErrorState } from '../../components/common/States';
import { Spinner } from '../../components/common/Spinner';

function isPendingBooking(status?: BookingStatus): boolean {
  return status === 'PENDING' || status === 'PENDING_PAYMENT';
}

const PAYMENT_METHOD_LABELS: Record<
  MockPaymentMethod,
  { label: string; subtitle: string; icon: 'upi' | 'card' | 'net' }
> = {
  MOCK_UPI: { label: 'Mock UPI', subtitle: 'Instant simulated UPI approval', icon: 'upi' },
  MOCK_CARD: { label: 'Mock Card', subtitle: 'Simulated credit / debit card', icon: 'card' },
  MOCK_NETBANKING: { label: 'Mock NetBanking', subtitle: 'Simulated bank transfer', icon: 'net' },
};

export function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentBooking, setCurrentBooking, setPaymentStatus } = useBookingContext();
  const { showToast } = useToast();

  const bookingIdParam = searchParams.get('bookingId') || currentBooking?.id;

  const [booking, setBooking] = useState<Booking | null>(currentBooking);
  const [paymentSession, setPaymentSession] = useState<InitiatePaymentResponse | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<MockPaymentMethod>('MOCK_UPI');
  const [isLoadingBooking, setIsLoadingBooking] = useState<boolean>(Boolean(bookingIdParam));
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const processingInFlightRef = useRef(false);

  const loadBooking = useCallback(
    async (id: string) => {
      setIsLoadingBooking(true);
      setLoadError(null);
      try {
        const fresh = await bookingService.getBookingById(id);
        setBooking(fresh);
        setCurrentBooking(fresh);
      } catch (err) {
        setLoadError(extractApiError(err, 'Unable to load booking checkout details.').message);
      } finally {
        setIsLoadingBooking(false);
      }
    },
    [setCurrentBooking],
  );

  useEffect(() => {
    if (bookingIdParam) {
      void loadBooking(bookingIdParam);
    } else {
      setIsLoadingBooking(false);
    }
  }, [bookingIdParam, loadBooking]);

  useEffect(() => {
    if (booking && booking.status === 'CONFIRMED') {
      navigate(`/booking/confirmation/${booking.id}`, { replace: true });
    }
  }, [booking, navigate]);

  useEffect(() => {
    if (!booking?.expiresAt || !isPendingBooking(booking.status)) {
      setSecondsLeft(null);
      return;
    }

    const updateTimer = () => {
      const diff = Math.floor((new Date(booking.expiresAt!).getTime() - Date.now()) / 1000);
      setSecondsLeft(Math.max(0, diff));
    };

    updateTimer();
    const interval = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(interval);
  }, [booking?.expiresAt, booking?.status]);

  const isExpired = useMemo(
    () =>
      booking?.status === 'EXPIRED' ||
      (typeof secondsLeft === 'number' && secondsLeft <= 0 && isPendingBooking(booking?.status)),
    [booking?.status, secondsLeft],
  );

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handlePayNow = async (outcome: 'SUCCESS' | 'FAILED' = 'SUCCESS') => {
    if (!booking || isExpired || processingInFlightRef.current) return;

    processingInFlightRef.current = true;
    setIsProcessingPayment(true);
    setPaymentError(null);

    try {
      const initiated =
        paymentSession && paymentSession.bookingId === booking.id
          ? paymentSession
          : await paymentService.initiatePayment({ bookingId: booking.id });

      setPaymentSession(initiated);

      const processed = await paymentService.processPayment(initiated.paymentId, {
        outcome,
        paymentMethod: selectedMethod,
        ...(outcome === 'FAILED' ? { failureReason: 'Simulated failure by customer' } : {}),
      });

      setPaymentStatus(processed.paymentStatus);

      const freshBooking = await bookingService.getBookingById(booking.id);
      setBooking(freshBooking);
      setCurrentBooking(freshBooking);

      if (freshBooking.status === 'CONFIRMED') {
        showToast('Payment processed and booking confirmed!', 'success');
        navigate(`/booking/confirmation/${freshBooking.id}`, { replace: true });
      } else if (outcome === 'FAILED' || processed.paymentStatus === 'FAILED') {
        // Clear stale failed payment session so a fresh retry initiates a new payment if needed
        setPaymentSession(null);
        setPaymentError(
          processed.message ||
            'Mock payment failed. You can retry while your seat hold is still active.',
        );
        showToast('Payment failed. Please retry.', 'error');
      } else {
        setPaymentError(
          processed.message ||
            `Booking is currently in ${freshBooking.status} state. Click "Check Booking Status" to refresh.`,
        );
      }
    } catch (err) {
      const apiErr = extractApiError(err, 'Unable to process payment. Please try again.');
      setPaymentSession(null);
      if (apiErr.status === 409 || apiErr.status === 410) {
        await loadBooking(booking.id);
      }
      setPaymentError(apiErr.message);
      showToast(apiErr.message, 'error');
    } finally {
      processingInFlightRef.current = false;
      setIsProcessingPayment(false);
    }
  };

  const availableOptions: MockPaymentMethod[] = paymentSession?.availablePaymentOptions?.length
    ? paymentSession.availablePaymentOptions
    : ['MOCK_UPI', 'MOCK_CARD', 'MOCK_NETBANKING'];

  return (
    <MainLayout>
      <div className="cinema-container space-y-6 py-6 sm:py-8">
        <div>
          <Link
            to={booking?.showId ? `/shows/${booking.showId}/seats` : '/'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cx-secondary transition-colors hover:text-cx-text"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to seat selection
          </Link>
        </div>

        {isLoadingBooking ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-96 lg:col-span-7" />
            <Skeleton className="h-96 lg:col-span-5" />
          </div>
        ) : loadError ? (
          <ErrorState
            title="Checkout unavailable"
            message={loadError}
            onRetry={bookingIdParam ? () => void loadBooking(bookingIdParam) : undefined}
          />
        ) : !booking ? (
          <EmptyState
            title="No active booking found"
            description="Select seats for a movie showtime first to proceed to checkout."
            action={
              <Link to="/" className="cinema-btn-primary">
                Browse Movies
              </Link>
            }
          />
        ) : isExpired ? (
          <ErrorState
            title="Seat reservation expired"
            message="Your temporary seat hold has expired. Return to seat selection to pick available seats again."
            action={
              <Link to={`/shows/${booking.showId}/seats`} className="cinema-btn-primary">
                Return to Seat Selection
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* LEFT: Booking Info + Mock Payment Gateway Options */}
            <div className="space-y-6 lg:col-span-7">
              <div className="cinema-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(255,255,255,0.07)] pb-4">
                  <div>
                    <h1 className="font-heading text-2xl font-bold text-cx-text">
                      Review &amp; Pay
                    </h1>
                    <p className="mt-1 font-mono text-xs text-cx-muted">
                      Booking ID:{' '}
                      <span className="text-cx-secondary">
                        {booking.bookingReference || booking.id}
                      </span>
                    </p>
                  </div>
                  {typeof secondsLeft === 'number' && (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-[rgba(243,182,77,0.35)] bg-[rgba(243,182,77,0.1)] px-3 py-1.5 font-mono text-xs font-semibold text-cx-warning">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Hold expires in {formatTimer(secondsLeft)}</span>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-col gap-5 sm:flex-row">
                  <div className="h-32 w-22 shrink-0 overflow-hidden rounded-xl border border-[rgba(120,170,220,0.18)] bg-cx-app">
                    {booking.moviePosterUrl ? (
                      <img
                        src={booking.moviePosterUrl}
                        alt={booking.movieTitle}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-20 items-center justify-center text-cx-muted">
                        <Film className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-3 text-sm">
                    <h2 className="font-heading text-lg font-bold text-cx-text">
                      {booking.movieTitle}
                    </h2>
                    <div className="grid gap-2 text-xs text-cx-secondary sm:grid-cols-2">
                      <p className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-cx-blue-electric" />
                        <span>
                          {booking.theatreName} · {booking.screenName}
                        </span>
                      </p>
                      <p className="flex items-center gap-2">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-cx-blue-electric" />
                        <span>
                          {formatShowDate(booking.showDate)} at {formatShowTime(booking.startTime)}
                        </span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-[rgba(120,170,220,0.14)] bg-cx-app p-3.5">
                      <p className="cx-label text-[10px]">
                        Reserved Seats ({booking.seats.length})
                      </p>
                      <p className="mt-1 font-mono text-xs font-semibold text-cx-text">
                        {booking.seats.map((s) => s.seatNumber).join(', ')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="cinema-card space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-base font-bold text-cx-text">
                    Select Payment Method
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(70,160,245,0.35)] bg-cx-action/15 px-2.5 py-0.5 text-[11px] font-semibold text-cx-blue-soft">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Demo Mock Gateway
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-cx-secondary">
                  {paymentSession?.notice ||
                    'Mock payment gateway for development and demonstration. Amounts are calculated server-side from your reserved seats.'}
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {availableOptions.map((method) => {
                    const meta = PAYMENT_METHOD_LABELS[method] || {
                      label: method,
                      subtitle: 'Simulated payment',
                      icon: 'card',
                    };
                    const active = selectedMethod === method;
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setSelectedMethod(method)}
                        className={`flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-all ${
                          active
                            ? 'border-cx-focus bg-[#133A68] text-white shadow-blueGlow'
                            : 'border-[rgba(120,170,220,0.16)] bg-cx-app text-cx-secondary hover:border-[rgba(70,160,245,0.35)] hover:text-cx-text'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs font-semibold">
                          {meta.icon === 'upi' ? (
                            <Smartphone className="h-4 w-4 text-cx-blue-electric" />
                          ) : meta.icon === 'net' ? (
                            <Building className="h-4 w-4 text-cx-blue-electric" />
                          ) : (
                            <CreditCard className="h-4 w-4 text-cx-blue-electric" />
                          )}
                          <span>{meta.label}</span>
                        </div>
                        <span className="text-[11px] opacity-80">{meta.subtitle}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentError && (
                  <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-xl border border-[rgba(240,106,117,0.4)] bg-[rgba(240,106,117,0.1)] p-4 text-xs text-cx-text"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-cx-error" />
                      <span>{paymentError}</span>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => void loadBooking(booking.id)}
                        className="inline-flex items-center gap-1.5 font-semibold text-cx-blue-soft underline"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Check Booking Status
                      </button>
                    </div>
                  </div>
                )}

                {isProcessingPayment && (
                  <div className="flex items-center gap-3 rounded-xl border border-[rgba(70,160,245,0.35)] bg-[#133A68]/50 p-4 text-xs text-cx-text">
                    <Spinner className="h-4 w-4" />
                    <span>Processing payment and issuing your digital ticket...</span>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Authoritative Order Summary */}
            <aside className="cinema-card sticky top-6 space-y-5 p-6 lg:col-span-5">
              <h2 className="border-b border-[rgba(255,255,255,0.07)] pb-4 font-heading text-lg font-bold text-cx-text">
                Order Summary
              </h2>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between text-cx-secondary">
                  <span>Tickets ({booking.seats.length})</span>
                  <span className="font-mono font-medium text-cx-text">
                    {formatCurrency(booking.subtotalAmount, booking.currency)}
                  </span>
                </div>
                {booking.convenienceFee > 0 && (
                  <div className="flex items-center justify-between text-cx-secondary">
                    <span>Convenience Fee</span>
                    <span className="font-mono font-medium text-cx-text">
                      {formatCurrency(booking.convenienceFee, booking.currency)}
                    </span>
                  </div>
                )}
                {booking.taxAmount > 0 && (
                  <div className="flex items-center justify-between text-cx-secondary">
                    <span>Taxes &amp; GST</span>
                    <span className="font-mono font-medium text-cx-text">
                      {formatCurrency(booking.taxAmount, booking.currency)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-[rgba(255,255,255,0.07)] pt-3">
                  <span className="text-sm font-bold text-cx-text">Total Payable</span>
                  <span className="font-heading text-2xl font-bold text-cx-text">
                    {formatCurrency(booking.totalAmount, booking.currency)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={isProcessingPayment || isExpired}
                  onClick={() => void handlePayNow('SUCCESS')}
                  className="cinema-btn-primary w-full py-3.5 text-sm"
                >
                  {isProcessingPayment ? (
                    <>
                      <Spinner className="h-4 w-4 text-white" />
                      Processing Payment...
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      Pay {formatCurrency(booking.totalAmount, booking.currency)}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={isProcessingPayment || isExpired}
                  onClick={() => void handlePayNow('FAILED')}
                  className="cinema-btn-secondary w-full py-2 text-xs text-cx-secondary"
                >
                  Simulate Failed Payment
                </button>
              </div>

              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-cx-muted">
                <CheckCircle2 className="h-3.5 w-3.5 text-cx-success" />
                Booking confirms only after server-side payment processing.
              </p>
            </aside>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
