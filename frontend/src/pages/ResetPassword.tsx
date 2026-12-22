import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { useAuth } from '@/contexts/AuthContext';
import {
  resetPasswordSchema,
  type ResetPasswordFormValues,
} from '@/utils/validation';

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { resetPasswordWithToken } = useAuth();
  const token = searchParams.get('token') ?? '';

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  const handleReset = async (values: ResetPasswordFormValues) => {
    if (!token) {
      setErrorMsg('Reset token is missing from the URL.');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    const { error } = await resetPasswordWithToken(token, values.newPassword);
    setSubmitting(false);

    if (error) {
      setErrorMsg(error);
      return;
    }

    setDone(true);
    toast.success('Password reset successfully.');
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <div className="card-elevated p-6 sm:p-8">
          <h1 className="font-serif text-2xl font-bold text-[#1B4332]">
            Set New Password
          </h1>
          <p className="mt-1 text-xs text-[#6B7280]">
            Choose a strong password with at least 8 characters, including letters and numbers.
          </p>

          {done ? (
            <div className="mt-6 space-y-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#16A34A]">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm font-medium text-[#1F2937]">
                Your password has been updated.
              </p>
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="w-full rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white hover:bg-[#23533F]"
              >
                Sign In Now
              </button>
            </div>
          ) : !token ? (
            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Invalid reset link. Please request a new password reset email.</span>
              </div>
              <Link
                to="/forgot-password"
                className="block rounded-xl bg-[#1B4332] py-2.5 text-center text-xs font-semibold text-white"
              >
                Request New Reset Link
              </Link>
            </div>
          ) : (
            <form
              onSubmit={form.handleSubmit(handleReset)}
              className="mt-5 space-y-4"
              noValidate
            >
              {errorMsg ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              ) : null}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                  New Password
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                  <input
                    type="password"
                    autoComplete="new-password"
                    {...form.register('newPassword')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2.5 pl-10 pr-3 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </div>
                {form.formState.errors.newPassword ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {form.formState.errors.newPassword.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                  Confirm Password
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  {...form.register('confirmPassword')}
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
                {form.formState.errors.confirmPassword ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {form.formState.errors.confirmPassword.message}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white transition hover:bg-[#23533F] disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Reset Password
              </button>
            </form>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
