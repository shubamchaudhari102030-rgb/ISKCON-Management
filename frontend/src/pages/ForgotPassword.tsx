import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { useAuth } from '@/contexts/AuthContext';
import {
  forgotPasswordSchema,
  type ForgotPasswordFormValues,
} from '@/utils/validation';

export function ForgotPassword() {
  const { requestPasswordReset, passwordResetEnabled } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const handleSubmit = async (values: ForgotPasswordFormValues) => {
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    const res = await requestPasswordReset(values.email);
    setSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      return;
    }

    setSuccessMsg(
      res.message ??
        'If an account exists for that email address, password reset instructions have been sent.'
    );
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <div className="card-elevated p-6 sm:p-8">
          <h1 className="font-serif text-2xl font-bold text-[#1B4332]">
            Forgot Password
          </h1>
          <p className="mt-1 text-xs text-[#6B7280]">
            Enter your registered email address to receive a secure password reset link.
          </p>

          {!passwordResetEnabled ? (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Email delivery (SMTP) is not currently configured on this server. Ask your
              administrator to configure SMTP settings in <code>backend/.env</code> to send
              reset emails.
            </div>
          ) : null}

          {errorMsg ? (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {successMsg ? (
            <div
              role="status"
              className="mt-4 flex items-start gap-2.5 rounded-xl border border-green-200 bg-[#F0FDF4] p-3 text-xs text-[#16A34A]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          ) : null}

          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="mt-5 space-y-4"
            noValidate
          >
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="devotee@example.com"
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

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white transition hover:bg-[#23533F] disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Send Reset Link
            </button>
          </form>

          <div className="mt-6 border-t border-[#E5EAE6] pt-4 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Sign In
            </Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
