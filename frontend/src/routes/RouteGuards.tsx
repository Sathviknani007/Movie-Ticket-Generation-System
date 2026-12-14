import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FullPageLoader } from '../components/common/Spinner';

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <FullPageLoader label="Verifying your session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  const fromState = (
    location.state as {
      from?: { pathname?: string; search?: string };
    } | null
  )?.from;

  const redirectTarget = fromState?.pathname
    ? `${fromState.pathname}${fromState.search || ''}`
    : '/';

  if (isLoading) {
    return <FullPageLoader label="Checking authentication..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  return <Outlet />;
}
