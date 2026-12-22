import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { useAuth } from '@/contexts/AuthContext';
import {
  loginSchema,
  signUpSchema,
  type LoginFormValues,
  type SignUpFormValues,
} from '@/utils/validation';

type AuthMode = 'login' | 'signup';

export function Login() {
  const {
    user,
    isAdmin,
    authError,
    googleEnabled,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
  } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const rawFrom = (location.state as { from?: string } | null)?.from;
  const redirectTarget =
    rawFrom && rawFrom.startsWith('/') && rawFrom !== '/login'
      ? rawFrom
      : isAdmin
        ? '/admin'
        : '/dashboard';

  useEffect(() => {
    if (user) {
      navigate(redirectTarget, { replace: true });
    }
  }, [user, navigate, redirectTarget]);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const signUpForm = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { fullName: '', email: '', password: '', confirmPassword: '' },
  });

  const handleLogin = async (values: LoginFormValues) => {
    setSubmitting(true);
    setFormError(null);
    const { error } = await signInWithEmail(values.email, values.password);
    setSubmitting(false);

    if (error) {
      setFormError(error);
      return;
    }

    toast.success('Signed in successfully.');
  };

  const handleSignUp = async (values: SignUpFormValues) => {
    setSubmitting(true);
    setFormError(null);
    const { error } = await signUpWithEmail(
      values.fullName,
      values.email,
      values.password
    );
    setSubmitting(false);

    if (error) {
      setFormError(error);
      return;
    }

    toast.success('Welcome to ISKCON VOICE! Your account is ready.');
  };

  const handleGoogleSignIn = () => {
    if (!googleEnabled) {
      setFormError(
        'Google OAuth is not configured on the backend yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env, or sign in with email.'
      );
      return;
    }
    signInWithGoogle(redirectTarget);
  };

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <div className="card-elevated p-6 sm:p-8">
          <div className="text-center">
            <img
              src="/logo.svg"
              alt="ISKCON VOICE"
              className="mx-auto h-12 w-12 rounded-2xl shadow-xs"
            />
            <h1 className="mt-4 font-serif text-2xl font-bold text-[#1B4332]">
              {mode === 'login' ? 'Sign In to ISKCON VOICE' : 'Create Community Account'}
            </h1>
            <p className="mt-1 text-xs text-[#6B7280]">
              {mode === 'login'
                ? 'Access your reports or submit a new concern securely.'
                : 'New registrations receive standard community member access.'}
            </p>
          </div>

          <div className="mt-6 grid grid-cols-2 rounded-xl bg-[#F2F7F4] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setFormError(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-[#1B4332] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#1B4332]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setFormError(null);
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'signup'
                  ? 'bg-white text-[#1B4332] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#1B4332]'
              }`}
            >
              Register
            </button>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignIn}
            className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#E5EAE6] bg-white px-4 py-2.5 text-sm font-semibold text-[#1F2937] transition hover:bg-[#F8FAF8] disabled:opacity-60"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E5EAE6]" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#6B7280]">
              or with email
            </span>
            <div className="h-px flex-1 bg-[#E5EAE6]" />
          </div>

          {formError || authError ? (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError || authError}</span>
            </div>
          ) : null}

          {mode === 'login' ? (
            <form
              onSubmit={loginForm.handleSubmit(handleLogin)}
              className="space-y-4"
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
                    {...loginForm.register('email')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2.5 pl-10 pr-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </div>
                {loginForm.formState.errors.email ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {loginForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#1F2937]">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-[#52796F] hover:text-[#1B4332] hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    {...loginForm.register('password')}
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
                {loginForm.formState.errors.password ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {loginForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white transition hover:bg-[#23533F] disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Sign In
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                <span className="text-[#6B7280]">
                  New here?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setFormError(null);
                    }}
                    className="font-semibold text-[#1B4332] hover:underline"
                  >
                    Create Account
                  </button>
                </span>
                <Link
                  to="/admin/login"
                  className="font-semibold text-[#52796F] hover:text-[#1B4332] hover:underline"
                >
                  Admin Login →
                </Link>
              </div>
            </form>
          ) : (
            <form
              onSubmit={signUpForm.handleSubmit(handleSignUp)}
              className="space-y-4"
              noValidate
            >
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="Your name"
                    {...signUpForm.register('fullName')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2.5 pl-10 pr-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </div>
                {signUpForm.formState.errors.fullName ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {signUpForm.formState.errors.fullName.message}
                  </p>
                ) : null}
              </div>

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
                    {...signUpForm.register('email')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2.5 pl-10 pr-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </div>
                {signUpForm.formState.errors.email ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {signUpForm.formState.errors.email.message}
                  </p>
                ) : null}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#1F2937]">Password</label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-[#52796F] hover:text-[#1B4332] hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Minimum 8 chars with letter & number"
                    {...signUpForm.register('password')}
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
                {signUpForm.formState.errors.password ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {signUpForm.formState.errors.password.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                  Confirm Password
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    {...signUpForm.register('confirmPassword')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2.5 pl-10 pr-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </div>
                {signUpForm.formState.errors.confirmPassword ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {signUpForm.formState.errors.confirmPassword.message}
                  </p>
                ) : null}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1B4332] py-3 text-sm font-semibold text-white transition hover:bg-[#23533F] disabled:opacity-60"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Create Account
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-[11px] leading-relaxed text-[#6B7280]">
            By continuing, you agree to our{' '}
            <Link to="/privacy" className="font-medium text-[#1B4332] hover:underline">
              Privacy Policy
            </Link>
            . All protected API endpoints enforce JWT authentication and server-side
            authorization.
          </p>
        </div>
      </div>
    </PublicLayout>
  );
}
