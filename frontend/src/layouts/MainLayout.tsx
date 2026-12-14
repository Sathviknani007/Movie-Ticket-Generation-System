import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { LocationModal } from '../components/layout/LocationModal';

export function MainLayout({
  children,
  focusSearch = false,
}: {
  children: React.ReactNode;
  focusSearch?: boolean;
}) {
  return (
    <div className="cinematix-stage md:p-4 lg:p-7 xl:p-9">
      {/* Layer 2: Electric Blue Outer Frame */}
      <div className="cinematix-blue-frame mx-auto min-h-screen w-full max-w-[1460px] md:min-h-[calc(100vh-2rem)] md:rounded-[28px] md:p-4 lg:min-h-[calc(100vh-3.5rem)] lg:rounded-[32px] lg:px-[5%] lg:py-8">
        {/* Layer 3: Dark Midnight-Navy Inner Application */}
        <div className="cinematix-app-shell flex min-h-screen flex-col overflow-hidden md:min-h-[calc(100vh-4rem)] md:rounded-[22px] lg:min-h-[calc(100vh-7.5rem)] lg:rounded-[26px]">
          <Navbar focusSearch={focusSearch} />

          <main className="flex-1 animate-cx-in">{children}</main>

          <footer className="mt-10 border-t border-[rgba(255,255,255,0.07)] px-4 py-4 sm:px-7">
            <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <span className="font-heading text-sm font-bold text-cx-text">Cinematix</span>
                <span className="text-[11px] text-cx-muted">
                  Real-time cinema seating &amp; verified QR tickets
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs text-cx-secondary">
                <Link to="/" className="transition-colors hover:text-cx-text">
                  Movies
                </Link>
                <Link to="/theatres" className="transition-colors hover:text-cx-text">
                  Theatres
                </Link>
                <Link to="/shows" className="transition-colors hover:text-cx-text">
                  Shows
                </Link>
                <Link to="/bookings" className="transition-colors hover:text-cx-text">
                  My Bookings
                </Link>
                <Link to="/profile" className="transition-colors hover:text-cx-text">
                  Profile
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </div>
      <LocationModal />
    </div>
  );
}
