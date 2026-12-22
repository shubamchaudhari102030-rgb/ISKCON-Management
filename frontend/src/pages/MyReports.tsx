import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  Building2,
  FilePlus2,
  FilterX,
  Inbox,
  Lightbulb,
  MessageSquareText,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { AttachmentPreviewModal } from '@/components/common/AttachmentPreviewModal';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { CardListSkeleton } from '@/components/common/LoadingSkeleton';
import { Pagination } from '@/components/common/Pagination';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SuggestionStatusBadge } from '@/components/common/SuggestionStatusBadge';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { ReportCard } from '@/components/reports/ReportCard';
import { useAuth } from '@/contexts/AuthContext';
import { useDepartments } from '@/hooks/useDepartments';
import {
  fetchDepartmentAssignedReports,
  fetchMyReports,
  getAttachmentSignedUrl,
} from '@/services/reportService';
import { fetchMySuggestions } from '@/services/suggestionService';
import type {
  DepartmentAssignedReport,
  Report,
  ReportAttachment,
  ReportStatus,
  Suggestion,
  SuggestionStatus,
} from '@/types/api';
import { REPORT_STATUSES, SUGGESTION_STATUSES } from '@/utils/constants';
import { formatAppError } from '@/utils/errors';
import { formatDateTime } from '@/utils/format';

const PAGE_SIZE = 8;

export function MyReports() {
  const { user } = useAuth();
  const { departments } = useDepartments({ activeOnly: false });
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab =
    searchParams.get('tab') === 'suggestions' ? 'suggestions' : 'mine';
  const [activeTab, setActiveTab] = useState<'mine' | 'suggestions' | 'dept'>(
    initialTab
  );

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param === 'suggestions') setActiveTab('suggestions');
  }, [searchParams]);

  // My Reports State
  const [reports, setReports] = useState<Report[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasAnyReports, setHasAnyReports] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ReportStatus | 'ALL'>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  // My Suggestions State
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [sugTotal, setSugTotal] = useState(0);
  const [sugLoading, setSugLoading] = useState(false);
  const [sugStatusFilter, setSugStatusFilter] = useState<SuggestionStatus | 'ALL'>('ALL');
  const [sugDeptFilter, setSugDeptFilter] = useState<string>('ALL');
  const [sugPage, setSugPage] = useState(1);

  // Dept Queue
  const [deptQueue, setDeptQueue] = useState<DepartmentAssignedReport[]>([]);

  // Attachment preview
  const [previewAttachment, setPreviewAttachment] = useState<ReportAttachment | null>(
    null
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadReports = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setError(null);

    try {
      const result = await fetchMyReports({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch,
        status: statusFilter,
        departmentId: departmentFilter,
        sortOrder,
      });

      setReports(result.reports);
      setTotalCount(result.totalCount);

      const noFiltersActive =
        !debouncedSearch && statusFilter === 'ALL' && departmentFilter === 'ALL';
      if (noFiltersActive) {
        setHasAnyReports(result.totalCount > 0);
      } else if (hasAnyReports === null) {
        const baseline = await fetchMyReports({ page: 1, pageSize: 1 });
        setHasAnyReports(baseline.totalCount > 0);
      }
    } catch (err) {
      setError(formatAppError(err, 'Unable to load your reports.'));
    } finally {
      setIsLoading(false);
    }
  }, [
    user,
    page,
    debouncedSearch,
    statusFilter,
    departmentFilter,
    sortOrder,
    hasAnyReports,
  ]);

  const loadSuggestions = useCallback(async () => {
    if (!user) return;
    setSugLoading(true);
    try {
      const res = await fetchMySuggestions({
        page: sugPage,
        pageSize: PAGE_SIZE,
        status: sugStatusFilter,
        departmentId: sugDeptFilter,
      });
      setSuggestions(res.suggestions);
      setSugTotal(res.totalCount);
    } catch {
      setSuggestions([]);
    } finally {
      setSugLoading(false);
    }
  }, [user, sugPage, sugStatusFilter, sugDeptFilter]);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  useEffect(() => {
    void loadSuggestions();
  }, [loadSuggestions]);

  useEffect(() => {
    if (!user) return;
    void fetchDepartmentAssignedReports()
      .then((rows) => setDeptQueue(rows))
      .catch(() => setDeptQueue([]));
  }, [user]);

  const handlePreviewAttachment = async (
    reportId: string,
    attachment: ReportAttachment
  ) => {
    try {
      const signed = await getAttachmentSignedUrl(reportId, attachment.id);
      setPreviewAttachment(attachment);
      setPreviewUrl(signed);
    } catch (err) {
      toast.error(formatAppError(err, 'Unable to access attachment.'));
    }
  };

  const clearFilters = () => {
    setSearch('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setDepartmentFilter('ALL');
    setSortOrder('desc');
    setPage(1);
  };

  const filtersActive =
    Boolean(debouncedSearch) || statusFilter !== 'ALL' || departmentFilter !== 'ALL';

  const switchTab = (tab: 'mine' | 'suggestions' | 'dept') => {
    setActiveTab(tab);
    if (tab === 'suggestions') {
      setSearchParams({ tab: 'suggestions' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#52796F]">
              Personal Activity & Resolution Tracker
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-[#1B4332]">
              My Reports & Suggestions
            </h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Track status updates, administrator responses, and private attachments for your
              submissions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/submit-report"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#23533F]"
            >
              <FilePlus2 className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
              Submit Problem
            </Link>
            <Link
              to="/submit-report?type=Suggestion"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/60 bg-[#FDFBF2] px-4 py-2.5 text-xs font-semibold text-[#1B4332] transition hover:bg-[#FAF3DC]"
            >
              <Lightbulb className="h-4 w-4 text-[#B89322]" aria-hidden="true" />
              Submit Suggestion
            </Link>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2 border-b border-[#E5EAE6] pb-3">
          <button
            type="button"
            onClick={() => switchTab('mine')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'mine'
                ? 'bg-[#1B4332] text-white'
                : 'bg-white text-[#6B7280] hover:bg-[#F2F7F4]'
            }`}
          >
            My Reports ({totalCount})
          </button>
          <button
            type="button"
            onClick={() => switchTab('suggestions')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'suggestions'
                ? 'bg-[#1B4332] text-white'
                : 'bg-white text-[#6B7280] hover:bg-[#F2F7F4]'
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            My Suggestions ({sugTotal})
          </button>
          {deptQueue.length > 0 ? (
            <button
              type="button"
              onClick={() => switchTab('dept')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'dept'
                  ? 'bg-[#1B4332] text-white'
                  : 'bg-white text-[#6B7280] hover:bg-[#F2F7F4]'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              Department Assigned Queue ({deptQueue.length})
            </button>
          ) : null}
        </div>

        {activeTab === 'dept' ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-[#D3E2DD] bg-[#F2F7F4] p-3.5 text-xs text-[#1B4332]">
              Showing reports assigned to your department stewardship. Submitters who chose
              anonymous mode are displayed as <strong>Anonymous Devotee</strong>.
            </div>
            {deptQueue.map((item) => (
              <div key={item.id} className="card-elevated p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#F2F7F4] px-2.5 py-1 font-mono text-xs font-bold text-[#1B4332]">
                      {item.reportId}
                    </span>
                    <StatusBadge status={item.status} />
                    <PriorityBadge priority={item.priority} />
                  </div>
                  <span className="text-xs text-[#6B7280]">
                    Submitted by:{' '}
                    <strong className="text-[#1F2937]">{item.submitterDisplay}</strong>
                  </span>
                </div>
                <p className="mt-2 text-xs font-medium text-[#52796F]">
                  {item.departmentName} · {item.reportType} · {formatDateTime(item.createdAt)}
                </p>
                <p className="mt-1.5 text-sm font-bold text-[#1F2937]">{item.title}</p>
                <p className="mt-1 text-sm text-[#374151]">{item.description}</p>
                {item.adminRemarks ? (
                  <p className="mt-3 rounded-lg bg-[#F8FAF8] p-2.5 text-xs text-[#4B5563]">
                    <strong>Admin Response:</strong> {item.adminRemarks}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        ) : activeTab === 'suggestions' ? (
          <div className="mt-6 space-y-5">
            <div className="card-elevated grid gap-3 p-4 sm:grid-cols-2">
              <select
                value={sugStatusFilter}
                onChange={(e) => {
                  setSugStatusFilter(e.target.value as SuggestionStatus | 'ALL');
                  setSugPage(1);
                }}
                aria-label="Filter suggestions by status"
                className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              >
                <option value="ALL">All Suggestion Statuses</option>
                {SUGGESTION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={sugDeptFilter}
                onChange={(e) => {
                  setSugDeptFilter(e.target.value);
                  setSugPage(1);
                }}
                aria-label="Filter suggestions by department"
                className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            {sugLoading ? (
              <CardListSkeleton rows={3} />
            ) : suggestions.length === 0 ? (
              <EmptyState
                icon={Lightbulb}
                title="No suggestions found"
                description="Share constructive suggestions to improve departmental seva and facilities."
                action={
                  <Link
                    to="/submit-report?type=Suggestion"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white"
                  >
                    Submit Your First Suggestion
                  </Link>
                }
              />
            ) : (
              <div className="space-y-4">
                {suggestions.map((sug) => (
                  <div key={sug.id} className="card-elevated p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-[#FAF3DC] px-2.5 py-1 font-mono text-xs font-bold text-[#8F6F12]">
                          {sug.suggestionId}
                        </span>
                        <SuggestionStatusBadge status={sug.status} />
                      </div>
                      <span className="text-xs text-[#6B7280]">
                        {formatDateTime(sug.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-[#1F2937]">{sug.title}</h3>
                    <p className="mt-0.5 text-xs font-medium text-[#52796F]">
                      {sug.department?.name ?? 'Department'}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#374151]">
                      {sug.description}
                    </p>
                    {sug.adminResponse ? (
                      <div className="mt-4 rounded-xl border border-[#D3E2DD] bg-[#F2F7F4] p-3.5 text-xs">
                        <p className="flex items-center gap-1.5 font-semibold text-[#1B4332]">
                          <MessageSquareText className="h-3.5 w-3.5" />
                          Administrative Response
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-[#1F2937]">
                          {sug.adminResponse}
                        </p>
                      </div>
                    ) : null}
                  </div>
                ))}
                <Pagination
                  page={sugPage}
                  pageSize={PAGE_SIZE}
                  totalCount={sugTotal}
                  onPageChange={setSugPage}
                />
              </div>
            )}
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {hasAnyReports !== false ? (
              <div className="card-elevated grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-12">
                <div className="relative lg:col-span-5">
                  <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by Report ID, Title, or keyword"
                    aria-label="Search reports"
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2 pl-9 pr-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="lg:col-span-3">
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as ReportStatus | 'ALL');
                      setPage(1);
                    }}
                    aria-label="Filter by status"
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  >
                    <option value="ALL">All Statuses</option>
                    {REPORT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <select
                    value={departmentFilter}
                    onChange={(e) => {
                      setDepartmentFilter(e.target.value);
                      setPage(1);
                    }}
                    aria-label="Filter by department"
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  >
                    <option value="ALL">All Departments</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
                      setPage(1);
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-xs font-semibold text-[#1F2937] transition hover:bg-[#E8F1EC]"
                  >
                    <ArrowUpDown className="h-3.5 w-3.5 text-[#52796F]" aria-hidden="true" />
                    {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
                  </button>
                </div>
              </div>
            ) : null}

            {isLoading ? (
              <CardListSkeleton rows={3} />
            ) : error ? (
              <ErrorState message={error} onRetry={() => void loadReports()} />
            ) : reports.length === 0 ? (
              filtersActive ? (
                <EmptyState
                  icon={FilterX}
                  title="No matching reports found"
                  description="Try clearing or adjusting your search query and status/department filters."
                  action={
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="rounded-xl border border-[#E5EAE6] bg-white px-5 py-2.5 text-sm font-semibold text-[#1B4332] hover:bg-[#F2F7F4]"
                    >
                      Clear All Filters
                    </button>
                  }
                />
              ) : (
                <EmptyState
                  icon={Inbox}
                  title="You haven't submitted any reports yet."
                  description="Have a departmental problem, suggestion, or personal concern? Submit it anytime and track its resolution here."
                  action={
                    <Link
                      to="/submit-report"
                      className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#23533F]"
                    >
                      <FilePlus2 className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                      Submit Your First Report
                    </Link>
                  }
                />
              )
            ) : (
              <div className="space-y-4">
                {reports.map((report) => (
                  <ReportCard
                    key={report.id}
                    report={report}
                    onPreviewAttachment={(rid, att) =>
                      void handlePreviewAttachment(rid, att)
                    }
                  />
                ))}
                <Pagination
                  page={page}
                  pageSize={PAGE_SIZE}
                  totalCount={totalCount}
                  onPageChange={setPage}
                />
              </div>
            )}
          </div>
        )}
      </div>

      <AttachmentPreviewModal
        attachment={previewAttachment}
        signedUrl={previewUrl}
        onClose={() => {
          setPreviewAttachment(null);
          setPreviewUrl(null);
        }}
      />
    </PublicLayout>
  );
}
