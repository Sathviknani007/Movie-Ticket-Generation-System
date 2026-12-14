import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Building,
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

  const loadBooking = useCallback(async (id: string) => {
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
  }, [setCurrentBooking]);

  useEffect(() => {
    if (bookingIdParam) {
      void loadBooking(bookingIdParam);
    } else {
      setIsLoadingBooking(false);
    }
  }, [bookingIdParam, loadBooking]);

  // If booking is already confirmed on load, redirect to confirmation
  useEffect(() => {
    if (booking && booking.status === 'CONFIRMED') {
      navigate(`/booking/confirmation/${booking.id}`, { replace: true });
    }
  }, [booking, navigate]);

  // Reservation countdown timer when expiresAt is supplied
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

      // Re-fetch authoritative booking state from backend before confirming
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
          name: 'CineVault',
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
            color: '#dc2626',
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
      <div className="cinema-container space-y-6 py-8">
        <div>
          <Link
            to={booking?.showId ? `/shows/${booking.showId}/seats` : '/'}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-cinema-muted hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to seat selection
          </Link>
        </div>

        {isLoadingBooking ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-96 rounded-2xl lg:col-span-7" />
            <Skeleton className="h-96 rounded-2xl lg:col-span-5" />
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
            message="Your temporary seat hold has expired. Please return to the seat map to pick available seats again."
            action={
              <Link to={`/shows/${booking.showId}/seats`} className="cinema-btn-primary">
                Return to Seat Selection
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left: Booking Details & Payment Methods */}
            <div className="space-y-6 lg:col-span-7">
              <div className="cinema-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cinema-border pb-4">
                  <div>
                    <h1 className="text-2xl font-extrabold text-white">Review & Pay</h1>
                    <p className="mt-1 text-xs text-cinema-muted">
                      Booking ID: <span className="font-mono text-zinc-300">{booking.id}</span>
                    </p>
                  </div>
                  {typeof secondsLeft === 'number' && (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold text-amber-200">
                      <Clock className="h-4 w-4 text-amber-400" />
                      <span>Hold expires in {formatTimer(secondsLeft)}</span>
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-3 text-sm">
                  <h2 className="text-lg font-bold text-white">{booking.movieTitle}</h2>
                  <div className="grid gap-2.5 text-zinc-300 sm:grid-cols-2">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-cinema-accent" />
                      <span>
                        {booking.theatreName} · {booking.screenName}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 shrink-0 text-cinema-accent" />
                      <span>
                        {formatShowDate(booking.showDate)} at {formatShowTime(booking.startTime)}
                      </span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-cinema-border bg-cinema-elevated p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-cinema-muted">
                      Reserved Seats ({booking.seats.length})
                    </p>
                    <p className="mt-1 font-mono text-sm font-bold text-white">
                      {booking.seats.map((s) => `${s.seatNumber} (${s.category})`).join(', ')}
                    </p>
                  </div>
                </div>
              </div>

              {/* Razorpay Standard Web Checkout info */}
              <div className="cinema-card space-y-4 p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white">Payment via Razorpay Checkout</h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Test Mode Ready
                  </span>
                </div>

                <p className="text-sm text-cinema-muted">
                  Clicking pay opens Razorpay&apos;s secure checkout sheet supporting all enabled
                  methods. Card numbers and UPI credentials are never collected or stored by this
                  frontend.
                </p>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="flex items-center gap-2.5 rounded-xl border border-cinema-border bg-cinema-elevated p-3 text-xs font-medium text-zinc-200">
                    <Smartphone className="h-4 w-4 text-cinema-accent" />
                    <span>UPI / QR Apps</span>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl border border-cinema-border bg-cinema-elevated p-3 text-xs font-medium text-zinc-200">
                    <CreditCard className="h-4 w-4 text-cinema-accent" />
                    <span>Credit & Debit Cards</span>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl border border-cinema-border bg-cinema-elevated p-3 text-xs font-medium text-zinc-200">
                    <Building className="h-4 w-4 text-cinema-accent" />
                    <span>Net Banking & More</span>
                  </div>
                </div>

                {paymentError && (
                  <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                      <span>{paymentError}</span>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => void loadBooking(booking.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white underline"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Check Booking Status
                      </button>
                    </div>
                  </div>
                )}

                {isVerifyingPayment && (
                  <div className="flex items-center gap-3 rounded-xl border border-sky-500/35 bg-sky-500/10 p-4 text-sm text-sky-100">
                    <Spinner className="h-4 w-4 text-sky-400" />
                    <span>Verifying payment signature with the server...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Price Breakdown & Pay Button */}
            <aside className="cinema-card sticky top-24 space-y-5 p-6 lg:col-span-5">
              <h2 className="border-b border-cinema-border pb-4 text-lg font-bold text-white">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between text-zinc-300">
                  <span>Tickets ({booking.seats.length})</span>
                  <span className="font-medium text-white">
                    {formatCurrency(booking.subtotalAmount, booking.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span>Convenience Fee</span>
                  <span className="font-medium text-white">
                    {formatCurrency(booking.convenienceFee ?? 0, booking.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span>Taxes & GST</span>
                  <span className="font-medium text-white">
                    {formatCurrency(booking.taxAmount ?? 0, booking.currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-cinema-border pt-3">
                  <span className="text-base font-bold text-white">Total Payable</span>
                  <span className="text-2xl font-extrabold text-white">
                    {formatCurrency(booking.totalAmount, booking.currency)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={isInitiatingPayment || isVerifyingPayment || isExpired}
                onClick={() => void handlePayNow()}
                className="cinema-btn-primary w-full py-3.5 text-base"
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

              <p className="flex items-center justify-center gap-1.5 text-center text-xs text-cinema-muted">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Booking confirms only after server-side signature verification.
              </p>
            </aside>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
