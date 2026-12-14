import React from 'react';
import { AlertTriangle, Film, RefreshCw } from 'lucide-react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="cinema-card flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(120,170,220,0.2)] bg-cx-tertiary text-cx-blue-soft">
        {icon || <Film className="h-5 w-5" />}
      </div>
      <h3 className="font-heading text-lg font-semibold text-cx-text">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-cx-secondary">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: React.ReactNode;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  action,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="cinema-card flex flex-col items-center justify-center border-[rgba(240,106,117,0.35)] px-6 py-12 text-center"
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[rgba(240,106,117,0.35)] bg-[rgba(240,106,117,0.1)] text-cx-error">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="font-heading text-lg font-semibold text-cx-text">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-cx-secondary">{message}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {onRetry && (
          <button type="button" onClick={onRetry} className="cinema-btn-secondary">
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </button>
        )}
        {action}
      </div>
    </div>
  );
}
