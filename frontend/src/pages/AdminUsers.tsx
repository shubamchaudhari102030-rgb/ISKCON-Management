import { useCallback, useEffect, useState } from 'react';
import {
  ClipboardList,
  Eye,
  Lightbulb,
  Loader2,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal } from '@/components/common/ConfirmModal';
import { ErrorState } from '@/components/common/ErrorState';
import { CardListSkeleton } from '@/components/common/LoadingSkeleton';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SuggestionStatusBadge } from '@/components/common/SuggestionStatusBadge';
import { AdminLayout } from '@/components/layout/AdminLayout';
import {
  fetchAdminUsers,
  fetchUserSubmissionHistory,
  manageAdminUser,
} from '@/services/adminService';
import type { AdminUserWithCounts, Report, Suggestion, UserProfile } from '@/types/api';
import { formatAppError } from '@/utils/errors';
import { formatDateShort, formatDateTime } from '@/utils/format';

export function AdminUsers() {
  const [users, setUsers] = useState<AdminUserWithCounts[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [confirmToggleUser, setConfirmToggleUser] =
    useState<AdminUserWithCounts | null>(null);

  // Submission history modal
  const [historyData, setHistoryData] = useState<{
    user: UserProfile;
    reports: Report[];
    suggestions: Suggestion[];
  } | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAdminUsers();
      setUsers(data);
    } catch (err) {
      setError(formatAppError(err, 'Failed to load users.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const confirmAndToggleActive = async () => {
    if (!confirmToggleUser) return;
    setBusyUserId(confirmToggleUser.id);
    try {
      await manageAdminUser({
        userId: confirmToggleUser.id,
        isActive: !confirmToggleUser.isActive,
      });
      toast.success(
        confirmToggleUser.isActive
          ? `${confirmToggleUser.fullName} has been deactivated.`
          : `${confirmToggleUser.fullName} has been reactivated.`
      );
      setConfirmToggleUser(null);
      await loadUsers();
    } catch (err) {
      toast.error(formatAppError(err));
    } finally {
      setBusyUserId(null);
    }
  };

  const openHistoryModal = async (u: AdminUserWithCounts) => {
    setLoadingHistory(true);
    try {
      const res = await fetchUserSubmissionHistory(u.id);
      setHistoryData(res);
    } catch (err) {
      toast.error(formatAppError(err, 'Unable to load user history.'));
    } finally {
      setLoadingHistory(false);
    }
  };

  const filtered = users.filter((u) => {
    if (statusFilter === 'ACTIVE' && !u.isActive) return false;
    if (statusFilter === 'INACTIVE' && u.isActive) return false;
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return (
      u.fullName.toLowerCase().includes(term) ||
      u.email.toLowerCase().includes(term)
    );
  });

  return (
    <AdminLayout
      title="User Management"
      subtitle="View registered devotees, profile history, submission counts, and account status"
    >
      <div className="space-y-5">
        <div className="card-elevated flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search community users by name or email..."
              aria-label="Search community users"
              className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2 pl-9 pr-3 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
            }
            aria-label="Filter by account status"
            className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs font-semibold text-[#1F2937]"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Accounts</option>
            <option value="INACTIVE">Deactivated Accounts</option>
          </select>
        </div>

        <div className="rounded-xl border border-[#D3E2DD] bg-[#F2F7F4] p-3.5 text-xs text-[#1B4332]">
          <ShieldCheck className="mr-1.5 inline h-4 w-4 text-[#52796F]" />
          Community member profiles never expose passwords or credentials. Administrator
          account permissions are managed separately by Super Admins.
        </div>

        {isLoading ? (
          <CardListSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadUsers()} />
        ) : (
          <div className="card-elevated overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-[#E5EAE6] bg-[#F8FAF8] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  <tr>
                    <th className="px-4 py-3.5">Member</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Submissions</th>
                    <th className="px-4 py-3.5">Registered</th>
                    <th className="px-4 py-3.5 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE6]">
                  {filtered.map((u) => {
                    const busy = busyUserId === u.id;
                    return (
                      <tr key={u.id} className="hover:bg-[#F8FAF8]">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[#1F2937]">
                            {u.fullName || 'Devotee'}
                          </p>
                          <p className="text-xs text-[#6B7280]">{u.email}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${
                              u.isActive
                                ? 'bg-[#F0FDF4] text-[#16A34A]'
                                : 'bg-[#FEF2F2] text-[#DC2626]'
                            }`}
                          >
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-medium text-[#1F2937]">
                          <span>{u.reportCount} reports</span>{' '}
                          <span className="text-[#6B7280]">
                            ({u.openReportCount} open)
                          </span>
                          <span className="ml-2 text-[#8F6F12]">
                            · {u.suggestionCount} suggestions
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                          {formatDateShort(u.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void openHistoryModal(u)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAE6] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#F2F7F4]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              History
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setConfirmToggleUser(u)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold disabled:opacity-45 ${
                                u.isActive
                                  ? 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100'
                                  : 'border-green-200 bg-[#F0FDF4] text-[#16A34A] hover:bg-green-100'
                              }`}
                            >
                              {busy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : u.isActive ? (
                                <>
                                  <UserX className="h-3.5 w-3.5" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5" />
                                  Activate
                                </>
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(confirmToggleUser)}
        title={
          confirmToggleUser?.isActive
            ? `Deactivate ${confirmToggleUser.fullName}?`
            : `Activate ${confirmToggleUser?.fullName ?? ''}?`
        }
        description={
          confirmToggleUser?.isActive
            ? 'Deactivated accounts cannot sign in or submit new reports until reactivated.'
            : 'Activating this account restores access to submit and track reports.'
        }
        confirmLabel={confirmToggleUser?.isActive ? 'Deactivate User' : 'Activate User'}
        variant={confirmToggleUser?.isActive ? 'danger' : 'primary'}
        busy={Boolean(busyUserId)}
        onCancel={() => setConfirmToggleUser(null)}
        onConfirm={() => void confirmAndToggleActive()}
      />

      {loadingHistory || historyData ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setHistoryData(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {loadingHistory || !historyData ? (
              <div className="flex items-center justify-center py-12 text-sm text-[#6B7280]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading submission history...
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between border-b border-[#E5EAE6] pb-4">
                  <div>
                    <h2 className="text-lg font-bold text-[#1B4332]">
                      {historyData.user.fullName}
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      {historyData.user.email} · Registered{' '}
                      {formatDateTime(historyData.user.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistoryData(null)}
                    className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F2F7F4]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-5 space-y-5">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                      <ClipboardList className="h-3.5 w-3.5 text-[#1B4332]" />
                      Submitted Reports ({historyData.reports.length})
                    </h3>
                    {historyData.reports.length === 0 ? (
                      <p className="mt-2 text-xs text-[#6B7280]">No reports submitted.</p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {historyData.reports.map((r) => (
                          <div
                            key={r.id}
                            className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono font-bold text-[#1B4332]">
                                  {r.reportId}
                                </span>
                                <StatusBadge status={r.status} />
                                <PriorityBadge priority={r.priority} />
                              </div>
                              <span className="text-[#6B7280]">
                                {formatDateShort(r.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 font-semibold text-[#1F2937]">{r.title}</p>
                            <p className="text-[#6B7280]">{r.department?.name}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#6B7280]">
                      <Lightbulb className="h-3.5 w-3.5 text-[#B89322]" />
                      Submitted Suggestions ({historyData.suggestions.length})
                    </h3>
                    {historyData.suggestions.length === 0 ? (
                      <p className="mt-2 text-xs text-[#6B7280]">
                        No suggestions submitted.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {historyData.suggestions.map((s) => (
                          <div
                            key={s.id}
                            className="rounded-xl border border-[#E5EAE6] bg-[#FDFBF2] p-3 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono font-bold text-[#8F6F12]">
                                  {s.suggestionId}
                                </span>
                                <SuggestionStatusBadge status={s.status} />
                              </div>
                              <span className="text-[#6B7280]">
                                {formatDateShort(s.createdAt)}
                              </span>
                            </div>
                            <p className="mt-1 font-semibold text-[#1F2937]">{s.title}</p>
                            <p className="text-[#6B7280]">{s.department?.name}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}
