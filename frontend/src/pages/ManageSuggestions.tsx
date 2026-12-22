import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Lightbulb,
  Loader2,
  Save,
  Search,
  Sparkles,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { CardListSkeleton } from '@/components/common/LoadingSkeleton';
import { Pagination } from '@/components/common/Pagination';
import { SuggestionStatusBadge } from '@/components/common/SuggestionStatusBadge';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { useDepartments } from '@/hooks/useDepartments';
import {
  fetchAllSuggestionsAdmin,
  updateAdminSuggestion,
} from '@/services/suggestionService';
import type { Suggestion, SuggestionStatus } from '@/types/api';
import { SUGGESTION_STATUSES } from '@/utils/constants';
import { formatAppError } from '@/utils/errors';
import { formatDateShort, formatDateTime, sanitizeCsvCell } from '@/utils/format';

const PAGE_SIZE = 12;

export function ManageSuggestions() {
  const { departments } = useDepartments({ activeOnly: false });

  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('ALL');
  const [status, setStatus] = useState<SuggestionStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);

  // Selected edit modal
  const [selected, setSelected] = useState<Suggestion | null>(null);
  const [editStatus, setEditStatus] = useState<SuggestionStatus>('Submitted');
  const [editDeptId, setEditDeptId] = useState('');
  const [editResponse, setEditResponse] = useState('');
  const [editInternal, setEditInternal] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadSuggestions = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchAllSuggestionsAdmin({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch,
        departmentId,
        status,
      });
      setSuggestions(res.suggestions);
      setTotalCount(res.totalCount);
    } catch (err) {
      setError(formatAppError(err, 'Failed to load suggestions.'));
    } finally {
      setIsLoading(false);
    }
  }, [page, debouncedSearch, departmentId, status]);

  useEffect(() => {
    void loadSuggestions();
  }, [loadSuggestions]);

  const openEditor = (s: Suggestion) => {
    setSelected(s);
    setEditStatus(s.status);
    setEditDeptId(String(s.department?.id || s.department?._id || ''));
    setEditResponse(s.adminResponse ?? '');
    setEditInternal(s.internalRemarks ?? '');
  };

  const handleSave = async (overrideStatus?: SuggestionStatus) => {
    if (!selected) return;
    setSaving(true);
    try {
      await updateAdminSuggestion(selected.id, {
        status: overrideStatus ?? editStatus,
        departmentId: editDeptId || undefined,
        adminResponse: editResponse.trim() ? editResponse.trim() : null,
        internalRemarks: editInternal.trim() ? editInternal.trim() : null,
      });
      toast.success('Suggestion updated cleanly.');
      setSelected(null);
      await loadSuggestions();
    } catch (err) {
      toast.error(formatAppError(err, 'Failed to update suggestion.'));
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    if (suggestions.length === 0) {
      toast.info('No suggestions in current view to export.');
      return;
    }
    const headers = [
      'Suggestion ID',
      'Title',
      'Department',
      'Submitted By',
      'Status',
      'Created At',
      'Implemented At',
      'Description',
      'Admin Response',
    ];
    const rows = suggestions.map((s) => {
      const submitter = typeof s.user === 'object' ? s.user : null;
      return [
        s.suggestionId,
        s.title,
        s.department?.name ?? '',
        submitter?.fullName ?? '',
        s.status,
        s.createdAt,
        s.implementedAt ?? '',
        s.description,
        s.adminResponse ?? '',
      ]
        .map(sanitizeCsvCell)
        .join(',');
    });
    const csv = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iskcon-voice-suggestions-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Suggestions exported to CSV.');
  };

  return (
    <AdminLayout
      title="Suggestion Management"
      subtitle="Review community suggestions, add responses, accept or track implementation"
      actions={
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAE6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#F2F7F4]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export CSV
        </button>
      }
    >
      <div className="space-y-5">
        <div className="card-elevated grid gap-3 p-4 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search suggestions by ID, title, or devotee..."
              aria-label="Search suggestions"
              className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2 pl-9 pr-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
              aria-label="Filter suggestions by department"
              className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs font-medium text-[#1F2937]"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as SuggestionStatus | 'ALL');
                setPage(1);
              }}
              aria-label="Filter suggestions by status"
              className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs font-medium text-[#1F2937]"
            >
              <option value="ALL">All Statuses</option>
              {SUGGESTION_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {isLoading ? (
          <CardListSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadSuggestions()} />
        ) : suggestions.length === 0 ? (
          <EmptyState
            icon={Lightbulb}
            title="No community suggestions found"
            description="Suggestions submitted by devotees appear here for administrative review."
          />
        ) : (
          <div className="card-elevated overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-[#E5EAE6] bg-[#F8FAF8] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  <tr>
                    <th className="px-4 py-3.5">Suggestion</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Submitted By</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Submitted</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE6]">
                  {suggestions.map((s) => {
                    const submitter = typeof s.user === 'object' ? s.user : null;
                    return (
                      <tr key={s.id} className="hover:bg-[#F8FAF8]">
                        <td className="max-w-[260px] px-4 py-3.5">
                          <span className="inline-block rounded bg-[#FAF3DC] px-2 py-0.5 font-mono text-xs font-bold text-[#8F6F12]">
                            {s.suggestionId}
                          </span>
                          <p className="mt-1 truncate text-xs font-semibold text-[#1F2937]">
                            {s.title}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-medium text-[#1F2937]">
                          {s.department?.name ?? '—'}
                        </td>
                        <td className="px-4 py-3.5 text-xs">
                          <p className="font-semibold text-[#1F2937]">
                            {submitter?.fullName ?? 'Devotee'}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">
                            {submitter?.email}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          <SuggestionStatusBadge status={s.status} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                          {formatDateShort(s.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openEditor(s)}
                            className="rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#23533F]"
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="px-4 pb-4">
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                totalCount={totalCount}
                onPageChange={setPage}
              />
            </div>
          </div>
        )}
      </div>

      {selected ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelected(null)}
        >
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#E5EAE6] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#FAF3DC] px-2.5 py-0.5 font-mono text-xs font-bold text-[#8F6F12]">
                    {selected.suggestionId}
                  </span>
                  <SuggestionStatusBadge status={selected.status} />
                </div>
                <h2 className="mt-2 text-lg font-bold text-[#1F2937]">
                  {selected.title}
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Submitted {formatDateTime(selected.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#F2F7F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="whitespace-pre-wrap rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-4 text-sm text-[#1F2937]">
                {selected.description}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Suggestion Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value as SuggestionStatus)
                    }
                    className="w-full rounded-xl border border-[#E5EAE6] bg-white px-3 py-2 text-sm"
                  >
                    {SUGGESTION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Department
                  </label>
                  <select
                    value={editDeptId}
                    onChange={(e) => setEditDeptId(e.target.value)}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-white px-3 py-2 text-sm"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Administrative Response (Visible to Devotee)
                </label>
                <textarea
                  rows={3}
                  value={editResponse}
                  onChange={(e) => setEditResponse(e.target.value)}
                  placeholder="Share decision rationale or implementation timeline..."
                  className="w-full rounded-xl border border-[#E5EAE6] bg-white p-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Internal Remarks (Admin Only)
                </label>
                <textarea
                  rows={2}
                  value={editInternal}
                  onChange={(e) => setEditInternal(e.target.value)}
                  placeholder="Private admin committee evaluation notes..."
                  className="w-full rounded-xl border border-[#E9D796] bg-[#FDFBF2] p-3 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-[#E5EAE6] pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('Under Review')}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Under Review
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('Accepted')}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-emerald-100"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Accept
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('Implemented')}
                  className="inline-flex items-center gap-1 rounded-lg border border-green-200 bg-[#F0FDF4] px-3 py-1.5 text-xs font-semibold text-[#16A34A] hover:bg-green-100"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Implemented
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave('Rejected')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-100"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject
                </button>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-xl border border-[#E5EAE6] px-4 py-2 text-xs font-semibold text-[#4B5563]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSave()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-5 py-2 text-xs font-semibold text-white hover:bg-[#23533F]"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5 text-[#D4AF37]" />
                )}
                Save Changes
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}
