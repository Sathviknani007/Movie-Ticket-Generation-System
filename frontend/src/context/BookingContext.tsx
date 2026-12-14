import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Booking, PaymentStatus, Seat, ShowSeatLayout } from '../types';
import { AUTH_LOGOUT_EVENT } from './AuthContext';

interface BookingContextValue {
  activeShow: ShowSeatLayout | null;
  selectedSeats: Seat[];
  currentBooking: Booking | null;
  paymentStatus: PaymentStatus | null;
  setActiveShow: (show: ShowSeatLayout | null) => void;
  setSelectedSeats: React.Dispatch<React.SetStateAction<Seat[]>>;
  setCurrentBooking: (booking: Booking | null) => void;
  setPaymentStatus: (status: PaymentStatus | null) => void;
  resetForShow: (showId: string) => void;
  resetBookingFlow: () => void;
}

const BookingContext = createContext<BookingContextValue | undefined>(undefined);

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [activeShow, setActiveShow] = useState<ShowSeatLayout | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
  const [currentBooking, setCurrentBooking] = useState<Booking | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus | null>(null);

  const resetBookingFlow = useCallback(() => {
    setActiveShow(null);
    setSelectedSeats([]);
    setCurrentBooking(null);
    setPaymentStatus(null);
  }, []);

  const resetForShow = useCallback((showId: string) => {
    setActiveShow((prev) => {
      if (prev && prev.showId !== showId) {
        setSelectedSeats([]);
        setCurrentBooking(null);
        setPaymentStatus(null);
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    const handleLogout = () => resetBookingFlow();
    window.addEventListener(AUTH_LOGOUT_EVENT, handleLogout);
    return () => window.removeEventListener(AUTH_LOGOUT_EVENT, handleLogout);
  }, [resetBookingFlow]);

  return (
    <BookingContext.Provider
      value={{
        activeShow,
        selectedSeats,
        currentBooking,
        paymentStatus,
        setActiveShow,
        setSelectedSeats,
        setCurrentBooking,
        setPaymentStatus,
        resetForShow,
        resetBookingFlow,
      }}
    >
      {children}
    </BookingContext.Provider>
  );
}

export function useBookingContext(): BookingContextValue {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error('useBookingContext must be used within a BookingProvider');
  }
  return context;
}
