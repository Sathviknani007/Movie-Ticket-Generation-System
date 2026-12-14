import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LogOut,
  MapPin,
  Menu,
  Search,
  SlidersHorizontal,
  Ticket,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLocationContext } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';
import { MovieSearchBar } from '../movie/MovieSearchBar';

export function CinematixWordmark() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2 font-heading text-lg font-bold tracking-tight text-cx-text transition-colors hover:text-cx-blue-soft sm:text-xl"
    >
      <span>Cinematix</span>
    </Link>
  );
}

export function Navbar({ focusSearch = false }: { focusSearch?: boolean }) {
  const { customer, isAuthenticated, logout } = useAuth();
  const { selectedLocation, openLocationModal } = useLocationContext();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(focusSearch);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusSearch) setSearchOpen(true);
  }, [focusSearch]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const handleLogout = async () => {
    setDrawerOpen(false);
    setUserMenuOpen(false);
    await logout();
    showToast('You have been signed out.', 'info');
    navigate('/login');
  };

  const locationLabel = selectedLocation
    ? selectedLocation.area
      ? `${selectedLocation.area}, ${selectedLocation.city}`
      : selectedLocation.city
    : 'All Cities';

  const drawerLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-cx-action text-white shadow-blueGlow'
        : 'text-cx-secondary hover:bg-cx-tertiary hover:text-cx-text'
    }`;

  return (
    <>
      <header className="relative z-30 border-b border-[rgba(255,255,255,0.07)] px-4 py-3.5 sm:px-7">
        <div className="grid grid-cols-3 items-center gap-2">
          {/* LEFT: Hamburger + Location Filter Chip */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="cx-icon-btn shrink-0"
            >
              <Menu className="h-4 w-4" />
            </button>

            {isAuthenticated && (
              <button
                type="button"
                onClick={openLocationModal}
                aria-label="Select city or location"
                className="inline-flex h-9 max-w-[175px] items-center gap-1.5 rounded-full border border-[rgba(120,170,220,0.16)] bg-cx-surface px-3 text-xs font-medium text-cx-secondary transition-colors hover:border-[rgba(70,160,245,0.35)] hover:text-cx-text"
              >
                <SlidersHorizontal className="hidden h-3.5 w-3.5 shrink-0 text-cx-blue-soft sm:inline" />
                <MapPin className="h-3.5 w-3.5 shrink-0 text-cx-blue-electric sm:hidden" />
                <span className="truncate">{locationLabel}</span>
              </button>
            )}
          </div>

          {/* CENTRE: Cinematix Brand */}
          <div className="flex justify-center">
            <CinematixWordmark />
          </div>

          {/* RIGHT: My Tickets Shortcut, Search Toggle, Profile */}
          <div className="flex items-center justify-end gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/bookings"
                  aria-label="My Bookings and Tickets"
                  title="My Bookings & Tickets"
                  className="cx-icon-btn hidden sm:inline-flex"
                >
                  <Ticket className="h-4 w-4" />
                </Link>

                <button
                  type="button"
                  onClick={() => setSearchOpen((prev) => !prev)}
                  aria-label="Search movies"
                  aria-expanded={searchOpen}
                  className={`cx-icon-btn ${
                    searchOpen ? 'border-[rgba(70,160,245,0.45)] text-cx-blue-soft' : ''
                  }`}
                >
                  <Search className="h-4 w-4" />
                </button>

                <div className="relative" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    aria-expanded={userMenuOpen}
                    aria-haspopup="menu"
                    aria-label="Profile menu"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[rgba(120,170,220,0.16)] bg-cx-surface pl-1.5 pr-2.5 text-xs font-medium text-cx-text transition-colors hover:border-[rgba(70,160,245,0.35)]"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cx-action/25 text-xs font-bold text-cx-blue-soft">
                      {customer?.fullName?.charAt(0).toUpperCase() || <UserIcon className="h-3.5 w-3.5" />}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-cx-muted" />
                  </button>

                  {userMenuOpen && (
                    <div
                      role="menu"
                      className="animate-cx-in absolute right-0 mt-2 w-56 rounded-2xl border border-[rgba(120,170,220,0.2)] bg-cx-surface p-1.5 shadow-app"
                    >
                      <div className="border-b border-[rgba(120,170,220,0.12)] px-3 py-2">
                        <p className="truncate text-xs font-semibold text-cx-text">
                          {customer?.fullName}
                        </p>
                        <p className="truncate text-[11px] text-cx-muted">{customer?.email}</p>
                      </div>
                      <Link
                        to="/bookings"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-cx-secondary transition-colors hover:bg-cx-tertiary hover:text-cx-text"
                      >
                        <Ticket className="h-3.5 w-3.5 text-cx-blue-soft" />
                        My Bookings &amp; Tickets
                      </Link>
                      <Link
                        to="/profile"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-cx-secondary transition-colors hover:bg-cx-tertiary hover:text-cx-text"
                      >
                        <UserIcon className="h-3.5 w-3.5 text-cx-blue-soft" />
                        Profile Settings
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => void handleLogout()}
                        className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-cx-error transition-colors hover:bg-[rgba(240,106,117,0.12)]"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="cinema-btn-ghost text-xs">
                  Sign In
                </Link>
                <Link to="/register" className="cinema-btn-primary px-4 py-1.5 text-xs">
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Expandable Header Search Row */}
        {isAuthenticated && searchOpen && (
          <div className="animate-cx-in mx-auto mt-3 max-w-xl">
            <MovieSearchBar
              autoFocus={searchOpen}
              onRequestClose={() => setSearchOpen(false)}
            />
          </div>
        )}
      </header>

      {/* Slide-In Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-start bg-[#05090F]/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="animate-cx-drawer flex h-full w-full max-w-xs flex-col justify-between border-r border-[rgba(120,170,220,0.18)] bg-cx-app p-6">
            <div>
              <div className="flex items-center justify-between border-b border-[rgba(120,170,220,0.14)] pb-4">
                <span className="font-heading text-lg font-bold text-cx-text">Cinematix</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="cx-icon-btn h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {isAuthenticated && (
                <div className="mt-4 flex items-center justify-between rounded-xl border border-[rgba(120,170,220,0.16)] bg-cx-surface px-3.5 py-2.5">
                  <div className="min-w-0">
                    <p className="cx-label text-[10px]">Location</p>
                    <p className="truncate text-xs font-medium text-cx-text">{locationLabel}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      openLocationModal();
                    }}
                    className="text-xs font-semibold text-cx-blue-soft hover:underline"
                  >
                    Change
                  </button>
                </div>
              )}

              <nav aria-label="Main navigation" className="mt-5 space-y-1.5">
                {isAuthenticated ? (
                  <>
                    <NavLink to="/" end onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                      Home
                    </NavLink>
                    <NavLink to="/shows" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                      Explore Movies
                    </NavLink>
                    <NavLink to="/theatres" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                      Theatres
                    </NavLink>
                    <NavLink to="/bookings" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                      My Bookings
                    </NavLink>
                    <NavLink to="/bookings" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                      My Tickets
                    </NavLink>
                    <NavLink to="/profile" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                      Profile
                    </NavLink>
                  </>
                ) : (
                  <>
                    <NavLink to="/login" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                      Sign In
                    </NavLink>
                    <NavLink to="/register" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                      Register
                    </NavLink>
                  </>
                )}
              </nav>
            </div>

            {isAuthenticated && customer && (
              <div className="space-y-3 border-t border-[rgba(120,170,220,0.14)] pt-4">
                <div>
                  <p className="truncate text-xs font-semibold text-cx-text">{customer.fullName}</p>
                  <p className="truncate text-[11px] text-cx-muted">{customer.email}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="cinema-btn-secondary w-full justify-between text-cx-error"
                >
                  <span>Sign Out</span>
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
