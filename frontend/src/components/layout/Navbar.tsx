import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Film,
  LogOut,
  MapPin,
  Menu,
  Search,
  Ticket,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLocationContext } from '../../context/LocationContext';
import { useToast } from '../../context/ToastContext';

export function Navbar() {
  const { customer, isAuthenticated, logout } = useAuth();
  const { selectedLocation, openLocationModal } = useLocationContext();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    showToast('You have been signed out.', 'info');
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-cinema-elevated text-white'
        : 'text-cinema-muted hover:bg-cinema-elevated/60 hover:text-white'
    }`;

  const locationLabel = selectedLocation
    ? selectedLocation.area
      ? `${selectedLocation.area}, ${selectedLocation.city}`
      : selectedLocation.city
    : 'Select city';

  return (
    <header className="sticky top-0 z-40 border-b border-cinema-border bg-cinema-bg/90 backdrop-blur-md">
      <div className="cinema-container flex h-16 items-center justify-between gap-3">
        {/* Left: Logo + Main Links */}
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cinema-accent shadow-glow">
              <Film className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-white">CineVault</span>
          </Link>

          {isAuthenticated && (
            <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
              <NavLink to="/" end className={navLinkClass}>
                Home
              </NavLink>
              <NavLink to="/theatres" className={navLinkClass}>
                Theatres
              </NavLink>
              <NavLink to="/shows" className={navLinkClass}>
                Shows
              </NavLink>
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
            </nav>
          )}
        </div>

        {/* Right: Location, Search shortcut, Auth/User */}
        <div className="flex items-center gap-2 sm:gap-3">
          {isAuthenticated && (
            <>
              <button
                type="button"
                onClick={openLocationModal}
                aria-label="Select city or location"
                className="inline-flex max-w-[180px] items-center gap-1.5 rounded-xl border border-cinema-border bg-cinema-surface px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-cinema-elevated sm:text-sm"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-cinema-accent" />
                <span className="truncate">{locationLabel}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/?focusSearch=1')}
                aria-label="Search movies"
                className="hidden rounded-xl border border-cinema-border bg-cinema-surface p-2 text-zinc-300 transition-colors hover:border-zinc-600 hover:text-white sm:inline-flex"
              >
                <Search className="h-4 w-4" />
              </button>
            </>
          )}

          {isAuthenticated && customer ? (
            <div className="relative hidden md:block" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="inline-flex items-center gap-2 rounded-xl border border-cinema-border bg-cinema-surface px-3 py-1.5 text-sm font-medium text-white transition-colors hover:border-zinc-600 hover:bg-cinema-elevated"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cinema-accent/20 text-xs font-bold text-cinema-accent">
                  {customer.fullName.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[120px] truncate">{customer.fullName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-2xl border border-cinema-border bg-cinema-surface p-1.5 shadow-card"
                >
                  <div className="border-b border-cinema-border px-3 py-2">
                    <p className="truncate text-sm font-semibold text-white">{customer.fullName}</p>
                    <p className="truncate text-xs text-cinema-muted">{customer.email}</p>
                  </div>
                  <Link
                    to="/bookings"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="mt-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-zinc-200 transition-colors hover:bg-cinema-elevated"
                  >
                    <Ticket className="h-4 w-4 text-cinema-accent" />
                    My Bookings
                  </Link>
                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-zinc-200 transition-colors hover:bg-cinema-elevated"
                  >
                    <UserIcon className="h-4 w-4 text-zinc-400" />
                    Profile Settings
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleLogout()}
                    className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-red-400 transition-colors hover:bg-red-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/login" className="cinema-btn-ghost">
                Sign in
              </Link>
              <Link to="/register" className="cinema-btn-primary">
                Register
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex rounded-xl border border-cinema-border bg-cinema-surface p-2 text-zinc-200 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-cinema-border bg-cinema-surface px-4 py-4 md:hidden">
          {isAuthenticated ? (
            <div className="space-y-2">
              <div className="mb-3 flex items-center gap-3 rounded-xl border border-cinema-border bg-cinema-elevated p-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cinema-accent/20 text-sm font-bold text-cinema-accent">
                  {customer?.fullName.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{customer?.fullName}</p>
                  <p className="truncate text-xs text-cinema-muted">{customer?.email}</p>
                </div>
              </div>
              <NavLink
                to="/"
                end
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-cinema-elevated"
              >
                Home & Movies
              </NavLink>
              <NavLink
                to="/theatres"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-cinema-elevated"
              >
                Theatres
              </NavLink>
              <NavLink
                to="/shows"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-cinema-elevated"
              >
                Shows
              </NavLink>
              <NavLink
                to="/bookings"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-cinema-elevated"
              >
                My Bookings
              </NavLink>
              <NavLink
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-200 hover:bg-cinema-elevated"
              >
                Profile
              </NavLink>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-400 hover:bg-red-500/10"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="cinema-btn-secondary w-full"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="cinema-btn-primary w-full"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
