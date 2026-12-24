import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { useAuth } from '@/contexts/AuthContext';

export function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completeOAuthToken } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const finishOAuth = async () => {
      const errParam = searchParams.get('error');
      if (errParam) {
        if (active) setError(errParam);
        return;
      }

      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const token = hashParams.get('token');
      if (window.location.hash) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`
        );
      }
      if (!token) {
        if (active) setError('Missing authentication token from OAuth callback.');
        return;
      }

      const res = await completeOAuthToken(token);
      if (res.error) {
        if (active) setError(res.error);
        return;
      }

      const nextParam = searchParams.get('next');
      const safeTarget =
        nextParam && nextParam.startsWith('/') ? nextParam : '/my-reports';

      if (active) {
        navigate(safeTarget, { replace: true });
      }
    };

    void finishOAuth();

    return () => {
      active = false;
    };
  }, [completeOAuthToken, navigate, searchParams]);

  return (
    <PublicLayout>
      <div className="mx-auto flex max-w-md flex-col items-center justify-center px-4 py-24 text-center">
        {error ? (
          <div className="card-elevated w-full p-8">
            <AlertTriangle className="mx-auto h-10 w-10 text-[#DC2626]" />
            <h1 className="mt-4 text-lg font-bold text-[#1F2937]">Authentication Error</h1>
            <p className="mt-2 text-sm text-[#6B7280]">{error}</p>
            <Link
              to="/login"
              className="mt-6 inline-block rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Return to Login
            </Link>
          </div>
        ) : (
          <div className="card-elevated w-full p-8">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#1B4332]" />
            <h1 className="mt-4 text-lg font-bold text-[#1F2937]">Completing Sign In...</h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Verifying your Google session securely. Please wait.
            </p>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
