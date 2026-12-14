import React from 'react';
import { Film } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { LocationModal } from '../components/layout/LocationModal';

export function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-cinema-bg text-cinema-text">
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="mt-16 border-t border-cinema-border bg-cinema-surface/70 py-8">
        <div className="cinema-container flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cinema-accent">
              <Film className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">CineVault</p>
              <p className="text-xs text-cinema-muted">
                Movie Ticket Generation & Seat Reservation System
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-cinema-muted">
            <Link to="/" className="hover:text-white">
              Movies
            </Link>
            <Link to="/theatres" className="hover:text-white">
              Theatres
            </Link>
            <Link to="/bookings" className="hover:text-white">
              My Bookings
            </Link>
            <Link to="/profile" className="hover:text-white">
              Profile
            </Link>
          </div>
        </div>
      </footer>
      <LocationModal />
    </div>
  );
}
