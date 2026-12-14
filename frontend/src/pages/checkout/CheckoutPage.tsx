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
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { Booking } from '../../types';
import { formatCurrency, formatShowDate, formatShowTime } from '../../utils/format';
import { openRazorpayCheckout, RazorpaySuccessPayload } from '../../utils/razorpay';
import { Skeleton } from '../../components/common/Skeleton';
import { EmptyState, ErrorState } from '../../components/common/States';
import { Spinner } from '../../components/common/Spinner';

export function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { customer } = useAuth();
  const { currentBooking, setCurrentBooking, setPaymentStatus } = useBookingContext();
  const { showToast } = useToast();

  const bookingIdParam = searchParams.get('bookingId') || currentBooking?.id;

  const [booking, setBooking] = useState<Booking | null>(currentBooking);
  const [isLoadingBooking, setIsLoadingBooking] = useState<boolean>(Boolean(bookingIdParam));
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const verificationInFlightRef = useRef(false);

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
    if (!booking?.expiresAt || booking.status !== 'PENDING_PAYMENT') {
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
      (typeof secondsLeft === 'number' && secondsLeft <= 0 && booking?.status === 'PENDING_PAYMENT'),
    [booking?.status, secondsLeft],
  );

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const handleVerifyPayment = async (
    targetBookingId: string,
    payload: RazorpaySuccessPayload,
  ) => {
    if (verificationInFlightRef.current) return;
    verificationInFlightRef.current = true;
    setIsVerifyingPayment(true);
    setPaymentError(null);

    try {
      const verifyRes = await paymentService.verifyPayment({
        bookingId: targetBookingId,
        razorpayOrderId: payload.razorpay_order_id,
        razorpayPaymentId: payload.razorpay_payment_id,
        razorpaySignature: payload.razorpay_signature,
      });

      setPaymentStatus(verifyRes.paymentStatus);

      const confirmedBooking = await bookingService.getBookingById(targetBookingId);
      setBooking(confirmedBooking);
      setCurrentBooking(confirmedBooking);

      if (confirmedBooking.status === 'CONFIRMED') {
        showToast('Payment verified and booking confirmed!', 'success');
        navigate(`/booking/confirmation/${confirmedBooking.id}`, { replace: true });
      } else if (confirmedBooking.status === 'PENDING_PAYMENT') {
        setPaymentError(
          'Your payment is still pending confirmation from the bank. Click "Check Booking Status" to refresh.',
        );
      } else {
        setPaymentError(
          verifyRes.message ||
            `Booking is currently in ${confirmedBooking.status} state. Please retry or contact support.`,
        );
      }
    } catch (err) {
      const apiErr = extractApiError(
        err,
        'Server payment verification failed. Please check booking status before retrying.',
      );
      setPaymentError(apiErr.message);
      showToast(apiErr.message, 'error');
    } finally {
      verificationInFlightRef.current = false;
      setIsVerifyingPayment(false);
    }
  };

  const handlePayNow = async () => {
    if (!booking || isExpired || isInitiatingPayment || isVerifyingPayment) return;

    setIsInitiatingPayment(true);
    setPaymentError(null);

    try {
      const order = await paymentService.createPaymentOrder({ bookingId: booking.id });
      const amountSubunits = order.amountInPaise ?? order.amount;

      await openRazorpayCheckout(
        {
          key: order.razorpayKeyId,
          amount: amountSubunits,
          currency: order.currency || booking.currency || 'INR',
          name: 'Cinematix',
          description:
            order.description ||
            `${booking.movieTitle} · ${booking.seats.map((s) => s.seatNumber).join(', ')}`,
          order_id: order.razorpayOrderId,
          prefill: {
            name: order.prefill?.name || customer?.fullName,
            email: order.prefill?.email || customer?.email,
            contact: order.prefill?.contact || customer?.phone,
          },
          theme: {
            color: '#168FF0',
          },
          modal: {
            ondismiss: () => {
              setPaymentError(
                'Checkout was closed before completing payment. You can retry while your seat reservation is active.',
              );
            },
          },
          handler: (response) => {
            void handleVerifyPayment(booking.id, response);
          },
        },
        (failure) => {
          const reason =
            failure.error?.description ||
            failure.error?.reason ||
            'Payment failed in Razorpay checkout.';
          setPaymentStatus('FAILED');
          setPaymentError(`${reason} Please try again or choose another payment method.`);
          showToast('Payment failed. Please retry.', 'error');
        },
      );
    } catch (err) {
      const apiErr = extractApiError(err, 'Unable to initiate Razorpay payment order.');
      if (apiErr.status === 409 || apiErr.status === 410) {
        await loadBooking(booking.id);
      }
      setPaymentError(apiErr.message);
      showToast(apiErr.message, 'error');
    } finally {
      setIsInitiatingPayment(false);
    }
  };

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
            {/* LEFT: Booking Info + Razorpay Checkout Methods */}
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
                        {booking.seats.map((s) => `${s.seatNumber} (${s.category})`).join(', ')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="cinema-card space-y-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-heading text-base font-bold text-cx-text">
                    Payment via Razorpay Checkout
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(54,201,143,0.35)] bg-[rgba(54,201,143,0.1)] px-2.5 py-0.5 text-[11px] font-semibold text-cx-success">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Server Verified
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-cx-secondary">
                  Clicking pay opens Razorpay Standard Web Checkout supporting UPI, cards, and net
                  banking. Sensitive payment details are never stored on the frontend.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex items-center gap-2.5 rounded-xl border border-[rgba(120,170,220,0.14)] bg-cx-app p-3 text-xs font-medium text-cx-text">
                    <Smartphone className="h-4 w-4 text-cx-blue-electric" />
                    <span>UPI / QR Apps</span>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl border border-[rgba(120,170,220,0.14)] bg-cx-app p-3 text-xs font-medium text-cx-text">
                    <CreditCard className="h-4 w-4 text-cx-blue-electric" />
                    <span>Credit &amp; Debit</span>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl border border-[rgba(120,170,220,0.14)] bg-cx-app p-3 text-xs font-medium text-cx-text">
                    <Building className="h-4 w-4 text-cx-blue-electric" />
                    <span>Net Banking</span>
                  </div>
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

                {isVerifyingPayment && (
                  <div className="flex items-center gap-3 rounded-xl border border-[rgba(70,160,245,0.35)] bg-[#133A68]/50 p-4 text-xs text-cx-text">
                    <Spinner className="h-4 w-4" />
                    <span>Verifying payment signature with the server...</span>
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
                <div className="flex items-center justify-between text-cx-secondary">
                  <span>Convenience Fee</span>
                  <span className="font-mono font-medium text-cx-text">
                    {formatCurrency(booking.convenienceFee ?? 0, booking.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-cx-secondary">
                  <span>Taxes &amp; GST</span>
                  <span className="font-mono font-medium text-cx-text">
                    {formatCurrency(booking.taxAmount ?? 0, booking.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-[rgba(255,255,255,0.07)] pt-3">
                  <span className="text-sm font-bold text-cx-text">Total Payable</span>
                  <span className="font-heading text-2xl font-bold text-cx-text">
                    {formatCurrency(booking.totalAmount, booking.currency)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={isInitiatingPayment || isVerifyingPayment || isExpired}
                onClick={() => void handlePayNow()}
                className="cinema-btn-primary w-full py-3.5 text-sm"
              >
                {isInitiatingPayment ? (
                  <>
                    <Spinner className="h-4 w-4 text-white" />
                    Preparing Razorpay...
                  </>
                ) : isVerifyingPayment ? (
                  <>
                    <Spinner className="h-4 w-4 text-white" />
                    Confirming Booking...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Pay {formatCurrency(booking.totalAmount, booking.currency)}
                  </>
                )}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-cx-muted">
                <CheckCircle2 className="h-3.5 w-3.5 text-cx-success" />
                Booking confirms only after server-side signature verification.
              </p>
            </aside>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
