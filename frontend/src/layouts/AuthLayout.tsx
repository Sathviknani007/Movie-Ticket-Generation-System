import React from 'react';
import { ShieldCheck, Ticket } from 'lucide-react';
import { CinematixWordmark } from '../components/layout/Navbar';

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
    <div className="cinematix-stage flex items-center justify-center md:p-5 lg:p-9">
      <div className="cinematix-blue-frame mx-auto w-full max-w-[1240px] md:rounded-[28px] md:p-4 lg:rounded-[32px] lg:p-7">
        <div className="cinematix-app-shell grid min-h-screen overflow-hidden md:min-h-[650px] md:rounded-[22px] lg:grid-cols-12 lg:rounded-[26px]">
          {/* Left Cinematix Intro Panel */}
          <div className="hidden flex-col justify-between border-r border-[rgba(120,170,220,0.14)] bg-gradient-to-br from-[#0E1A2D] via-[#0B1423] to-[#0E1F38] p-10 lg:col-span-6 lg:flex xl:p-12">
            <div className="flex items-center justify-between">
              <CinematixWordmark />
              <span className="rounded-full border border-[rgba(70,160,245,0.35)] bg-cx-action/15 px-3 py-1 text-[11px] font-semibold text-cx-blue-soft">
                Member Portal
              </span>
            </div>

            <div className="my-auto space-y-5 py-10">
              <h1 className="font-heading text-3xl font-bold leading-tight text-cx-text xl:text-4xl">
                Every seat, showtime, and digital pass in one place.
              </h1>
              <p className="max-w-md text-sm leading-relaxed text-cx-secondary">
                Sign in to explore theatres in your city, pick seats on live auditorium layouts,
                and unlock server-verified QR tickets.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-[rgba(255,255,255,0.07)] pt-6">
              <div className="flex items-start gap-2.5">
                <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-cx-blue-electric" />
                <div>
                  <p className="text-xs font-semibold text-cx-text">Instant QR &amp; PDF</p>
                  <p className="mt-0.5 text-[11px] text-cx-muted">
                    Backend-verified digital cinema tickets.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cx-success" />
                <div>
                  <p className="text-xs font-semibold text-cx-text">Cookie Security</p>
                  <p className="mt-0.5 text-[11px] text-cx-muted">
                    Protected HttpOnly JWT sessions.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="flex flex-col justify-center px-6 py-10 sm:px-12 lg:col-span-6">
            <div className="mb-8 flex items-center justify-between lg:hidden">
              <CinematixWordmark />
            </div>

            <div className="cinema-card mx-auto w-full max-w-md p-6 sm:p-8">
              <div className="mb-6 border-b border-[rgba(255,255,255,0.07)] pb-4">
                <h2 className="font-heading text-2xl font-bold text-cx-text">{title}</h2>
                <p className="mt-1 text-xs text-cx-secondary">{subtitle}</p>
              </div>
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
