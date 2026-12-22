import { useCallback, useEffect, useState } from 'react';
import { History, RefreshCw } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { CardListSkeleton } from '@/components/common/LoadingSkeleton';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { fetchRecentActivityLogs } from '@/services/adminService';
import type { ActivityEntityType, ActivityLogWithDetails } from '@/types/api';
import { formatAppError } from '@/utils/errors';
import { formatDateTime } from '@/utils/format';

const ENTITY_OPTIONS: Array<{ value: ActivityEntityType | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All Activity Categories' },
  { value: 'report', label: 'Reports & Status Changes' },
  { value: 'suggestion', label: 'Suggestions' },
  { value: 'department', label: 'Departments' },
  { value: 'user', label: 'User Accounts' },
  { value: 'announcement', label: 'Announcements' },
  { value: 'admin', label: 'Admin Accounts & Permissions' },
  { value: 'settings', label: 'Portal Settings' },
];

export function AdminActivityLogs() {
  const [logs, setLogs] = useState<ActivityLogWithDetails[]>([]);
  const [entityType, setEntityType] = useState<ActivityEntityType | 'ALL'>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchRecentActivityLogs({ limit: 150, entityType });
      setLogs(data);
    } catch (err) {
      setError(formatAppError(err, 'Unable to load activity logs.'));
    } finally {
      setIsLoading(false);
    }
  }, [entityType]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <AdminLayout
      title="Admin Activity Logs"
      subtitle="Immutable audit trail tracking reports, departments, users, announcements, and admin changes"
      actions={
        <button
          type="button"
          onClick={() => void loadLogs()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAE6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#F2F7F4]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      }
    >
      <div className="space-y-5">
        <div className="card-elevated flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#6B7280]">
            <History className="h-4 w-4 text-[#52796F]" />
            Showing latest 150 recorded actions
          </div>
          <select
            value={entityType}
            onChange={(e) =>
              setEntityType(e.target.value as ActivityEntityType | 'ALL')
            }
            aria-label="Filter activity category"
            className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs font-semibold text-[#1F2937]"
          >
            {ENTITY_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        {isLoading ? (
          <CardListSkeleton rows={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadLogs()} />
        ) : logs.length === 0 ? (
          <EmptyState
            icon={History}
            title="No activity logs recorded"
            description="Audit entries appear automatically as admins and community members interact with the portal."
          />
        ) : (
          <div className="card-elevated overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-[#E5EAE6] bg-[#F8FAF8] font-semibold uppercase tracking-wider text-[#6B7280]">
                  <tr>
                    <th className="px-4 py-3.5">Timestamp</th>
                    <th className="px-4 py-3.5">Admin / Actor</th>
                    <th className="px-4 py-3.5">Category & Target</th>
                    <th className="px-4 py-3.5">Action</th>
                    <th className="px-4 py-3.5">Details (Before → After)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE6]">
                  {logs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#F8FAF8]">
                      <td className="whitespace-nowrap px-4 py-3 text-[#6B7280]">
                        {formatDateTime(entry.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1F2937]">{entry.actorName}</p>
                        {entry.actorId ? (
                          <p className="font-mono text-[10px] text-[#6B7280]">
                            ID: {entry.actorId}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-block rounded bg-[#E8F1EC] px-2 py-0.5 text-[10px] font-bold uppercase text-[#1B4332]">
                          {entry.entityType}
                        </span>
                        <p className="mt-1 font-mono text-[11px] font-medium text-[#1F2937]">
                          {entry.entityLabel}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#1F2937]">
                        {entry.action}
                      </td>
                      <td className="max-w-[300px] px-4 py-3 text-[#4B5563]">
                        {entry.oldValue || entry.newValue ? (
                          <p className="break-words">
                            {entry.oldValue ? `${entry.oldValue} → ` : ''}
                            <strong className="text-[#1B4332]">{entry.newValue}</strong>
                          </p>
                        ) : (
                          '—'
                        )}
                        {entry.remarks ? (
                          <p className="mt-0.5 text-[11px] italic text-[#6B7280]">
                            Note: {entry.remarks}
                          </p>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
