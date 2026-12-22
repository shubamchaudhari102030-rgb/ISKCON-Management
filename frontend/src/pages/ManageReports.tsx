import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Archive,
  Download,
  EyeOff,
  FilterX,
  Inbox,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { ReportActionDrawer } from '@/components/admin/ReportActionDrawer';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { CardListSkeleton } from '@/components/common/LoadingSkeleton';
import { Pagination } from '@/components/common/Pagination';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { useDepartments } from '@/hooks/useDepartments';
import { fetchAdminDirectory, fetchAllReports } from '@/services/adminService';
import type {
  DirectoryMember,
  Report,
  ReportPriority,
  ReportStatus,
  ReportType,
} from '@/types/api';
import {
  REPORT_PRIORITIES,
  REPORT_STATUSES,
  REPORT_TYPES,
} from '@/utils/constants';
import { formatAppError } from '@/utils/errors';
import { formatDateShort, sanitizeCsvCell } from '@/utils/format';

const PAGE_SIZE = 12;

export function ManageReports() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { departments } = useDepartments({ activeOnly: false });

  const [reports, setReports] = useState<Report[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [members, setMembers] = useState<DirectoryMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('ALL');
  const [status, setStatus] = useState<ReportStatus | 'ALL'>('ALL');
  const [priority, setPriority] = useState<ReportPriority | 'ALL'>('ALL');
  const [reportType, setReportType] = useState<ReportType | 'ALL'>('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [page, setPage] = useState(1);

  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchAllReports({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch,
        departmentId,
        status,
        priority,
        reportType,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        showArchived,
      });
      setReports(result.reports);
      setTotalCount(result.totalCount);

      const openId = searchParams.get('open');
      if (openId) {
        const match = result.reports.find((r) => r.id === openId);
        if (match) {
          setSelectedReport(match);
        }
      }
    } catch (err) {
      setError(formatAppError(err, 'Failed to load reports.'));
    } finally {
      setIsLoading(false);
    }
  }, [
    page,
    debouncedSearch,
    departmentId,
    status,
    priority,
    reportType,
    startDate,
    endDate,
    showArchived,
    searchParams,
  ]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  useEffect(() => {
    void fetchAdminDirectory()
      .then((res) => setMembers(res))
      .catch(() => setMembers([]));
  }, []);

  const handleCloseDrawer = () => {
    setSelectedReport(null);
    if (searchParams.has('open')) {
      const next = new URLSearchParams(searchParams);
      next.delete('open');
      setSearchParams(next, { replace: true });
    }
  };

  const resetFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setDepartmentId('ALL');
    setStatus('ALL');
    setPriority('ALL');
    setReportType('ALL');
    setStartDate('');
    setEndDate('');
    setShowArchived(false);
    setPage(1);
  };

  const exportCsv = () => {
    if (reports.length === 0) {
      toast.info('No reports in current view to export.');
      return;
    }
    const headers = [
      'Report ID',
      'Title',
      'Department',
      'Report Type',
      'Submitted By',
      'Email',
      'Anonymous To Dept',
      'Priority',
      'Status',
      'Created At',
      'Resolved At',
      'Description',
      'Admin Remarks',
    ];
    const rows = reports.map((r) => {
      const submitter = typeof r.user === 'object' ? r.user : null;
      return [
        r.reportId,
        r.title || 'Community Report',
        r.department?.name ?? '',
        r.reportType,
        submitter?.fullName ?? '',
        submitter?.email ?? '',
        r.anonymous ? 'Yes' : 'No',
        r.priority,
        r.status,
        r.createdAt,
        r.resolvedAt ?? '',
        r.description,
        r.adminRemarks ?? '',
      ]
        .map(sanitizeCsvCell)
        .join(',');
    });
    const csv = [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iskcon-voice-reports-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported.');
  };

  return (
    <AdminLayout
      title="All Reports"
      subtitle="Search, filter, assign, update status, and audit community submissions"
      actions={
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAE6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#F2F7F4]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export View CSV
        </button>
      }
    >
      <div className="space-y-5">
        <div className="card-elevated space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative min-w-[240px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Report ID, Title, User Name, or Description..."
                aria-label="Search all reports"
                className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2.5 pl-9 pr-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-xs font-semibold text-[#4B5563]">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => {
                  setShowArchived(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded text-[#1B4332]"
              />
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              Show Archived
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <select
              value={departmentId}
              onChange={(e) => {
                setDepartmentId(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by department"
              className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs font-medium text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as ReportStatus | 'ALL');
                setPage(1);
              }}
              aria-label="Filter by status"
              className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs font-medium text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              {REPORT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value as ReportPriority | 'ALL');
                setPage(1);
              }}
              aria-label="Filter by priority"
              className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs font-medium text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Priorities</option>
              {REPORT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={reportType}
              onChange={(e) => {
                setReportType(e.target.value as ReportType | 'ALL');
                setPage(1);
              }}
              aria-label="Filter by report type"
              className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs font-medium text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            >
              <option value="ALL">All Report Types</option>
              {REPORT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              aria-label="Start date"
              className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />

            <div className="flex items-center gap-2">
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                aria-label="End date"
                className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={resetFilters}
                title="Reset all filters"
                className="shrink-0 rounded-xl border border-[#E5EAE6] bg-white p-2 text-[#6B7280] hover:bg-[#F2F7F4] hover:text-[#1B4332]"
              >
                <FilterX className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <CardListSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadReports()} />
        ) : reports.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="No reports match the current filters"
            description="Adjust your search query or date/status filters to see submissions."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-[#E5EAE6] bg-white px-5 py-2.5 text-xs font-semibold text-[#1B4332] hover:bg-[#F2F7F4]"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="card-elevated overflow-hidden">
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-[#E5EAE6] bg-[#F8FAF8] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  <tr>
                    <th className="px-4 py-3.5">Report ID & Title</th>
                    <th className="px-4 py-3.5">Department</th>
                    <th className="px-4 py-3.5">Report Type</th>
                    <th className="px-4 py-3.5">Submitted By</th>
                    <th className="px-4 py-3.5">Priority</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE6]">
                  {reports.map((report) => {
                    const submitter =
                      typeof report.user === 'object' ? report.user : null;
                    return (
                      <tr key={report.id} className="transition hover:bg-[#F8FAF8]">
                        <td className="max-w-[220px] px-4 py-3.5">
                          <span className="inline-block rounded-md bg-[#F2F7F4] px-2 py-0.5 font-mono text-xs font-bold text-[#1B4332]">
                            {report.reportId}
                          </span>
                          <p className="mt-1 truncate text-xs font-semibold text-[#1F2937]">
                            {report.title || 'Community Report'}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-[#1F2937]">
                          {report.department?.name ?? '—'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                          {report.reportType}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="text-xs">
                            <div className="flex items-center gap-1.5 font-semibold text-[#1F2937]">
                              <span>{submitter?.fullName ?? 'Member'}</span>
                              {report.anonymous ? (
                                <span
                                  title="Hidden from department members"
                                  className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-900"
                                >
                                  <EyeOff className="h-2.5 w-2.5" />
                                  Anon
                                </span>
                              ) : null}
                            </div>
                            <p className="text-[11px] text-[#6B7280]">{submitter?.email}</p>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <PriorityBadge priority={report.priority} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <StatusBadge status={report.status} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[#6B7280]">
                          {formatDateShort(report.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedReport(report)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#1B4332] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#23533F]"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                            Manage
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[#E5EAE6] md:hidden">
              {reports.map((report) => {
                const submitter = typeof report.user === 'object' ? report.user : null;
                return (
                  <div key={report.id} className="space-y-2.5 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-[#F2F7F4] px-2 py-0.5 font-mono text-xs font-bold text-[#1B4332]">
                        {report.reportId}
                      </span>
                      <StatusBadge status={report.status} />
                    </div>
                    <p className="text-sm font-semibold text-[#1F2937]">
                      {report.title || 'Community Report'}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <strong className="text-[#1F2937]">{report.department?.name}</strong>
                      <span className="text-[#6B7280]">· {report.reportType}</span>
                      <PriorityBadge priority={report.priority} />
                    </div>
                    <p className="text-xs text-[#6B7280]">
                      By {submitter?.fullName} ({submitter?.email}) ·{' '}
                      {formatDateShort(report.createdAt)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedReport(report)}
                      className="w-full rounded-xl bg-[#1B4332] py-2 text-xs font-semibold text-white"
                    >
                      View & Manage Report
                    </button>
                  </div>
                );
              })}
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

      <ReportActionDrawer
        report={selectedReport}
        departments={departments}
        members={members}
        onClose={handleCloseDrawer}
        onUpdated={loadReports}
      />
    </AdminLayout>
  );
}
