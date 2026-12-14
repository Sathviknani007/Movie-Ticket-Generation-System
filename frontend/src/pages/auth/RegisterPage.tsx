import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { AuthLayout } from '../../layouts/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractApiError } from '../../services/api';
import { Spinner } from '../../components/common/Spinner';

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(80, 'Full name cannot exceed 80 characters'),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
      .regex(/[a-z]/, 'Password must include at least one lowercase letter')
      .regex(/[0-9]/, 'Password must include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { register: registerCustomer } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const user = await registerCustomer({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      showToast(`Account created! Welcome, ${user.fullName}.`, 'success');
      navigate(intendedPath, { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err, 'Unable to create your account.');
      if (apiErr.fieldErrors) {
        for (const [field, message] of Object.entries(apiErr.fieldErrors)) {
          if (field === 'fullName' || field === 'email' || field === 'password') {
            setError(field, { message });
          }
        }
      }
      setServerError(apiErr.message);
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join Cinematix to book seats and manage your digital passes."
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
          <label
            htmlFor="register-fullName"
            className="mb-1.5 block text-xs font-medium text-cx-secondary"
          >
            Full name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
            <input
              id="register-fullName"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              aria-invalid={Boolean(errors.fullName)}
              className={`cinema-input pl-10 ${errors.fullName ? 'border-cx-error' : ''}`}
              {...register('fullName')}
            />
          </div>
          {errors.fullName && (
            <p className="mt-1.5 text-xs text-cx-error">{errors.fullName.message}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="mb-1.5 block text-xs font-medium text-cx-secondary"
          >
            Email address
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
            <input
              id="register-email"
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
            htmlFor="register-password"
            className="mb-1.5 block text-xs font-medium text-cx-secondary"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Min 8 chars, upper, lower & number"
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

        <div>
          <label
            htmlFor="register-confirmPassword"
            className="mb-1.5 block text-xs font-medium text-cx-secondary"
          >
            Confirm password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
            <input
              id="register-confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              aria-invalid={Boolean(errors.confirmPassword)}
              className={`cinema-input pl-10 pr-11 ${
                errors.confirmPassword ? 'border-cx-error' : ''
              }`}
              {...register('confirmPassword')}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-cx-secondary transition-colors hover:text-cx-text"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1.5 text-xs text-cx-error">{errors.confirmPassword.message}</p>
          )}
        </div>

        <button type="submit" disabled={isSubmitting} className="cinema-btn-primary mt-2 w-full py-3">
          {isSubmitting ? (
            <>
              <Spinner className="h-4 w-4 text-white" />
              Creating account...
            </>
          ) : (
            'Create account'
          )}
        </button>

        <p className="border-t border-[rgba(255,255,255,0.07)] pt-4 text-center text-xs text-cx-secondary">
          Already have an account?{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-semibold text-cx-blue-soft hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
