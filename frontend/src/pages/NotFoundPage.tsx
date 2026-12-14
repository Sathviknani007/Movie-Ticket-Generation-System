import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';

export function NotFoundPage() {
  return (
    <MainLayout>
      <div className="cinema-container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <span className="rounded-full border border-[rgba(70,160,245,0.35)] bg-cx-action/15 px-3 py-1 font-mono text-xs font-semibold text-cx-blue-soft">
          404
        </span>
        <h1 className="mt-3 font-heading text-3xl font-bold text-cx-text">Page not found</h1>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-cx-secondary">
          The page you requested does not exist or has been moved.
        </p>
        <Link to="/" className="cinema-btn-primary mt-6">
          <Home className="h-3.5 w-3.5" />
          Return to Home
        </Link>
      </div>
    </MainLayout>
  );
}
