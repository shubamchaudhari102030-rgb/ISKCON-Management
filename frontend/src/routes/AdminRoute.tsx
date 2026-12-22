import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { PageLoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { useAuth } from '@/contexts/AuthContext';
import type { AdminPermissionKey } from '@/types/api';

export function AdminRoute({
  children,
  requiredPermission,
}: {
  children: ReactNode;
  requiredPermission?: AdminPermissionKey;
}) {
  const { user, isAdmin, isLoading, hasPermission } = useAuth();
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

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAF8] px-4">
        <div className="card-elevated max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FEF2F2] text-[#DC2626]">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-[#1F2937]">Administrator Access Required</h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            Your account does not hold administrator privileges. All administrative
            operations are protected on the Express backend API.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link
              to="/dashboard"
              className="rounded-xl bg-[#1B4332] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#23533F]"
            >
              Go to User Dashboard
            </Link>
            <Link
              to="/"
              className="rounded-xl border border-[#E5EAE6] px-4 py-2.5 text-sm font-semibold text-[#1F2937] transition hover:bg-[#F2F7F4]"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAF8] px-4">
        <div className="card-elevated max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-[#1F2937]">Permission Restricted</h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            Your administrator role does not include permission for this section. Contact
            a Super Admin if you need access.
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              to="/admin"
              className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#23533F]"
            >
              Back to Admin Overview
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
