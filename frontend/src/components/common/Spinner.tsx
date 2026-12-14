import { Loader2 } from 'lucide-react';

export function Spinner({ className = 'h-4 w-4' }: { className?: string }) {
  return <Loader2 className={`animate-spin text-cx-blue-electric ${className}`} aria-hidden="true" />;
}

export function FullPageLoader({ label = 'Loading Cinematix...' }: { label?: string }) {
  return (
    <div className="cinematix-stage flex min-h-screen flex-col items-center justify-center gap-4 px-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[rgba(70,160,245,0.35)] bg-cx-surface shadow-blueGlow">
        <span className="font-heading text-xl font-bold tracking-tight text-cx-text">Cx</span>
      </div>
      <div className="flex items-center gap-2.5 text-sm font-medium text-cx-secondary">
        <Spinner className="h-4 w-4" />
        <span>{label}</span>
      </div>
    </div>
  );
}
