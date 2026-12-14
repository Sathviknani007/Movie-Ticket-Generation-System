import { Link } from 'react-router-dom';
import { Film, Home } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-cinema-bg px-4 text-center text-cinema-text">
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-cinema-border bg-cinema-surface text-cinema-accent shadow-glow">
        <Film className="h-8 w-8" />
      </div>
      <p className="font-mono text-sm font-bold text-cinema-accent">404</p>
      <h1 className="mt-2 text-3xl font-extrabold text-white">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-cinema-muted">
        The route you requested does not exist or has been moved.
      </p>
      <Link to="/" className="cinema-btn-primary mt-6">
        <Home className="h-4 w-4" />
        Return to Home
      </Link>
    </div>
  );
}
