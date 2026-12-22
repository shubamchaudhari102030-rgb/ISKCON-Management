import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { useAuth } from '@/contexts/AuthContext';
import { loginSchema, type LoginFormValues } from '@/utils/validation';

export function AdminLogin() {
  const { user, isAdmin, signInAsAdmin } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const rawFrom = (location.state as { from?: string } | null)?.from;
  const redirectTarget =
    rawFrom && rawFrom.startsWith('/admin') && rawFrom !== '/admin/login'
      ? rawFrom
      : '/admin';

  useEffect(() => {
    if (user && isAdmin) {
      navigate(redirectTarget, { replace: true });
    }
  }, [user, isAdmin, navigate, redirectTarget]);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const handleAdminSignIn = async (values: LoginFormValues) => {
    setSubmitting(true);
    setFormError(null);
    const { error } = await signInAsAdmin(values.email, values.password);
    setSubmitting(false);

    if (error) {
      setFormError(error);
      return;
    }

    toast.success('Administrator session authenticated.');
    navigate(redirectTarget, { replace: true });
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <div className="card-elevated border-[#D4AF37]/40 p-6 sm:p-8">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B4332] text-[#D4AF37] shadow-xs">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-serif text-2xl font-bold text-[#1B4332]">
              Administrator Sign In
            </h1>
            <p className="mt-1 text-xs text-[#6B7280]">
              Restricted portal for authorized ISKCON VOICE administrators.
            </p>
          </div>

          {formError ? (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          ) : null}

          <form
            onSubmit={form.handleSubmit(handleAdminSignIn)}
            className="mt-6 space-y-4"
            noValidate
          >
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="admin@iskconcommunity.org"
                  {...form.register('email')}
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2.5 pl-10 pr-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>
              {form.formState.errors.email ? (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {form.formState.errors.email.message}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...form.register('password')}
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2.5 pl-10 pr-10 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 text-[#6B7280] hover:text-[#1F2937]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {form.formState.errors.password ? (
                <p className="mt-1 text-xs text-[#DC2626]">
                  {form.formState.errors.password.message}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white transition hover:bg-[#23533F] disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Sign In as Administrator
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-[#E5EAE6] pt-4 text-xs">
            <Link
              to="/login"
              className="inline-flex items-center gap-1 font-semibold text-[#52796F] hover:text-[#1B4332] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              User Login
            </Link>
            <Link
              to="/forgot-password"
              className="font-medium text-[#6B7280] hover:text-[#1B4332] hover:underline"
            >
              Forgot Password?
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
