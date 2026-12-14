import React from 'react';
import { Film, ShieldCheck, Ticket, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-cinema-bg text-cinema-text lg:grid lg:grid-cols-12">
      {/* Left cinematic brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-cinema-border bg-cinema-surface p-10 lg:col-span-5 lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-cinema-accent/15 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-amber-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cinema-accent shadow-glow">
              <Film className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-white">
                CineVault
              </span>
              <span className="block text-xs font-medium uppercase tracking-widest text-cinema-muted">
                Cinema Ticketing
              </span>
            </div>
          </Link>

          <div className="mt-14 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-cinema-border bg-cinema-elevated px-3.5 py-1 text-xs font-medium text-zinc-300">
              <Sparkles className="h-3.5 w-3.5 text-cinema-accent" />
              Real-time seat selection & instant QR passes
            </span>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
              Your front-row pass to every premiere.
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-cinema-muted">
              Browse theatres in your city, pick exact seats on live auditorium maps, pay
              securely via Razorpay, and download verified PDF tickets in seconds.
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-4 border-t border-cinema-border pt-6">
          <div className="flex items-start gap-3">
            <Ticket className="mt-0.5 h-5 w-5 shrink-0 text-cinema-accent" />
            <div>
              <p className="text-sm font-semibold text-white">Verified Digital Tickets</p>
              <p className="text-xs text-cinema-muted">
                Every booking issues a tamper-proof QR code and downloadable PDF pass.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-white">Protected Sessions</p>
              <p className="text-xs text-cinema-muted">
                Secure HttpOnly cookie authentication and server-verified Razorpay checkout.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7 lg:px-12">
        <div className="mb-8 flex items-center gap-3 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cinema-accent shadow-glow">
            <Film className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-white">CineVault</span>
        </div>

        <div className="cinema-card w-full max-w-md p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-white">{title}</h2>
            <p className="mt-1.5 text-sm text-cinema-muted">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
