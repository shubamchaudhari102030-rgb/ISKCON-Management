import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { PageLoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { useAuth } from '@/contexts/AuthContext';

export function SuperAdminRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, isSuperAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <PageLoadingSkeleton />;
  }

  if (!user) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAF8] px-4">
        <div className="card-elevated max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-[#1F2937]">Super Admin Access Required</h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            Administrator account management and permission assignment are restricted
            exclusively to Super Admins.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to={isAdmin ? '/admin' : '/dashboard'}
              className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#23533F]"
            >
              {isAdmin ? 'Return to Admin Console' : 'Go to Dashboard'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
