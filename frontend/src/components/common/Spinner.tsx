import { Film, Loader2 } from 'lucide-react';

export function Spinner({ className = 'h-5 w-5' }: { className?: string }) {
  return <Loader2 className={`animate-spin text-cinema-accent ${className}`} aria-hidden="true" />;
}

export function FullPageLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-cinema-bg px-4">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cinema-border bg-cinema-surface shadow-glow">
        <Film className="h-7 w-7 text-cinema-accent" />
      </div>
      <div className="flex items-center gap-2.5 text-sm font-medium text-cinema-muted">
        <Spinner className="h-4 w-4" />
        <span>{label}</span>
      </div>
    </div>
  );
}
