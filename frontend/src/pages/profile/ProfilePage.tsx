import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate } from 'react-router-dom';
import { LogOut, Mail, MapPin, Phone, Save, User } from 'lucide-react';
import { MainLayout } from '../../layouts/MainLayout';
import { customerService } from '../../services/customerService';
import { extractApiError } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Skeleton } from '../../components/common/Skeleton';
import { ErrorState } from '../../components/common/States';
import { Spinner } from '../../components/common/Spinner';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  email: z.string().trim().email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^[+\d\s()-]{7,20}$/.test(v), 'Enter a valid phone number'),
  preferredCity: z.string().trim().optional(),
  preferredArea: z.string().trim().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const { setCustomer, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
  });

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const profile = await customerService.getProfile();
      setCustomer(profile);
      reset({
        fullName: profile.fullName || '',
        email: profile.email || '',
        phone: profile.phone || '',
        preferredCity: profile.preferredCity || '',
        preferredArea: profile.preferredArea || '',
      });
    } catch (err) {
      setLoadError(extractApiError(err, 'Unable to load your profile.').message);
    } finally {
      setIsLoading(false);
    }
  }, [reset, setCustomer]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const onSubmit = async (values: ProfileFormValues) => {
    try {
      const updated = await customerService.updateProfile({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone?.trim() || undefined,
        preferredCity: values.preferredCity?.trim() || undefined,
        preferredArea: values.preferredArea?.trim() || undefined,
      });
      setCustomer(updated);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      const apiErr = extractApiError(err, 'Unable to update profile.');
      if (apiErr.fieldErrors) {
        for (const [field, msg] of Object.entries(apiErr.fieldErrors)) {
          if (
            field === 'fullName' ||
            field === 'email' ||
            field === 'phone' ||
            field === 'preferredCity' ||
            field === 'preferredArea'
          ) {
            setError(field, { message: msg });
          }
        }
      }
      showToast(apiErr.message, 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast('Signed out successfully.', 'info');
    navigate('/login');
  };

  return (
    <MainLayout>
      <div className="cinema-container max-w-2xl space-y-6 py-6 sm:py-8">
        <div>
          <h1 className="font-heading text-2xl font-bold text-cx-text sm:text-3xl">
            Customer Profile
          </h1>
          <p className="mt-1 text-xs text-cx-secondary">
            Manage your contact information and default booking city.
          </p>
        </div>

        {isLoading ? (
          <Skeleton className="h-96 w-full" />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={() => void loadProfile()} />
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="cinema-card space-y-5 p-6 sm:p-8">
            <div>
              <label
                htmlFor="profile-fullName"
                className="mb-1.5 block text-xs font-medium text-cx-secondary"
              >
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
                <input
                  id="profile-fullName"
                  type="text"
                  className="cinema-input pl-10"
                  {...register('fullName')}
                />
              </div>
              {errors.fullName && (
                <p className="mt-1.5 text-xs text-cx-error">{errors.fullName.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="mb-1.5 block text-xs font-medium text-cx-secondary"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  className="cinema-input pl-10"
                  {...register('email')}
                />
              </div>
              <p className="mt-1 text-[11px] text-cx-muted">
                Registered account email is managed by authentication.
              </p>
              {errors.email && (
                <p className="mt-1.5 text-xs text-cx-error">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="profile-phone"
                className="mb-1.5 block text-xs font-medium text-cx-secondary"
              >
                Phone Number (Optional)
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
                <input
                  id="profile-phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  className="cinema-input pl-10"
                  {...register('phone')}
                />
              </div>
              {errors.phone && (
                <p className="mt-1.5 text-xs text-cx-error">{errors.phone.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-preferredCity"
                  className="mb-1.5 block text-xs font-medium text-cx-secondary"
                >
                  Preferred City
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-cx-muted" />
                  <input
                    id="profile-preferredCity"
                    type="text"
                    placeholder="Hyderabad"
                    className="cinema-input pl-10"
                    {...register('preferredCity')}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-preferredArea"
                  className="mb-1.5 block text-xs font-medium text-cx-secondary"
                >
                  Preferred Area
                </label>
                <input
                  id="profile-preferredArea"
                  type="text"
                  placeholder="Banjara Hills"
                  className="cinema-input"
                  {...register('preferredArea')}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(255,255,255,0.07)] pt-5">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="cinema-btn-danger"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>

              <button type="submit" disabled={isSubmitting} className="cinema-btn-primary">
                {isSubmitting ? (
                  <>
                    <Spinner className="h-3.5 w-3.5 text-white" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    Update Profile
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </MainLayout>
  );
}
