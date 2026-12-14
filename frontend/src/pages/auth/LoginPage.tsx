import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const fromState = (location.state as { from?: { pathname?: string; search?: string } } | null)
    ?.from;
  const intendedPath = fromState?.pathname
    ? `${fromState.pathname}${fromState.search || ''}`
    : '/';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const user = await login({
        email: values.email.trim(),
        password: values.password,
      });
      showToast(`Welcome back, ${user.fullName}!`, 'success');
      navigate(intendedPath, { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err, 'Invalid email or password.');
      if (apiErr.fieldErrors) {
        for (const [field, message] of Object.entries(apiErr.fieldErrors)) {
          if (field === 'email' || field === 'password') {
            setError(field, { message });
          }
        }
      }
      if (apiErr.status === 401) {
        setServerError('Invalid email or password. Please check your credentials.');
      } else {
        setServerError(apiErr.message);
      }
    }
  };

  return (
    <AuthLayout
      title="Sign in to your account"
      subtitle="Access your city theatres, seat reservations, and digital tickets."
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[rgba(240,106,117,0.4)] bg-[rgba(240,106,117,0.1)] p-3 text-xs text-cx-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-cx-error" />
            <span>{serverError}</span>
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-cx-secondary">
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              className={`cinema-input pl-10 ${errors.email ? 'border-cx-error' : ''}`}
              {...register('email')}
            />
          </div>
          {errors.email && <p className="mt-1.5 text-xs text-cx-error">{errors.email.message}</p>}
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-xs font-medium text-cx-secondary"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={Boolean(errors.password)}
              className={`cinema-input pl-10 pr-11 ${errors.password ? 'border-cx-error' : ''}`}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-cx-secondary transition-colors hover:text-cx-text"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1.5 text-xs text-cx-error">{errors.password.message}</p>
          )}
        </div>

        <button type="submit" disabled={isSubmitting} className="cinema-btn-primary mt-2 w-full py-3">
          {isSubmitting ? (
            <>
              <Spinner className="h-4 w-4 text-white" />
              Signing in...
            </>
          ) : (
            'Sign in'
          )}
        </button>

        <p className="border-t border-[rgba(255,255,255,0.07)] pt-4 text-center text-xs text-cx-secondary">
          New to Cinematix?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-cx-blue-soft hover:underline"
          >
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
