import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  Lightbulb,
  LogOut,
  Megaphone,
  MessageSquareText,
  User as UserIcon,
} from 'lucide-react';
import { ErrorState } from '@/components/common/ErrorState';
import { CardListSkeleton } from '@/components/common/LoadingSkeleton';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SuggestionStatusBadge } from '@/components/common/SuggestionStatusBadge';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { useAuth } from '@/contexts/AuthContext';
import { fetchPublishedAnnouncements } from '@/services/announcementService';
import { fetchMyReports } from '@/services/reportService';
import { fetchMySuggestions } from '@/services/suggestionService';
import type { Announcement, Report, Suggestion } from '@/types/api';
import { formatAppError } from '@/utils/errors';
import { formatDateShort } from '@/utils/format';

export function UserDashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const [reports, setReports] = useState<Report[]>([]);
  const [totalReports, setTotalReports] = useState(0);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [totalSuggestions, setTotalSuggestions] = useState(0);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [activeTab, setActiveTab] = useState<'reports' | 'suggestions'>('reports');

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [reportsRes, suggestionsRes, announcementsRes] = await Promise.all([
        fetchMyReports({ page: 1, pageSize: 50, sortOrder: 'desc' }),
        fetchMySuggestions({ page: 1, pageSize: 50 }),
        fetchPublishedAnnouncements().catch(() => [] as Announcement[]),
      ]);
      setReports(reportsRes.reports);
      setTotalReports(reportsRes.totalCount);
      setSuggestions(suggestionsRes.suggestions);
      setTotalSuggestions(suggestionsRes.totalCount);
      setAnnouncements(announcementsRes);
    } catch (err) {
      setError(formatAppError(err, 'Unable to load your dashboard.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const pendingCount = reports.filter(
    (r) =>
      r.status === 'Submitted' ||
      r.status === 'Pending' ||
      r.status === 'Reopened'
  ).length;
  const inProgressCount = reports.filter((r) => r.status === 'In Progress').length;
  const resolvedCount = reports.filter((r) => r.status === 'Resolved').length;
  const acceptedSuggestionsCount = suggestions.filter(
    (s) => s.status === 'Accepted' || s.status === 'Implemented'
  ).length;

  const recentReports = reports.slice(0, 5);
  const recentSuggestions = suggestions.slice(0, 5);

  const handleLogout = () => {
    signOut();
    navigate('/');
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Welcome & Quick Actions */}
        <div className="card-elevated flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#52796F]">
              Community Member Dashboard
            </p>
            <h1 className="mt-1 font-serif text-3xl font-bold text-[#1B4332]">
              Hare Krishna, {user?.fullName || 'Devotee'}
            </h1>
            <p className="mt-1 text-sm text-[#6B7280]">
              Submit departmental problems or community suggestions, track live resolutions,
              and read temple announcements.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/submit-report"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#23533F]"
            >
              <FilePlus2 className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
              Submit Problem
            </Link>
            <Link
              to="/submit-report?type=Suggestion"
              className="inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/60 bg-[#FDFBF2] px-4 py-2.5 text-xs font-semibold text-[#1B4332] transition hover:bg-[#FAF3DC]"
            >
              <Lightbulb className="h-4 w-4 text-[#B89322]" aria-hidden="true" />
              Submit Suggestion
            </Link>
            <Link
              to="/profile"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAE6] bg-white px-4 py-2.5 text-xs font-semibold text-[#1F2937] transition hover:bg-[#F2F7F4]"
            >
              <UserIcon className="h-3.5 w-3.5 text-[#52796F]" aria-hidden="true" />
              Edit Profile
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#DC2626] transition hover:bg-red-100"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Logout
            </button>
          </div>
        </div>

        {/* Published Community Announcements */}
        {announcements.length > 0 ? (
          <div className="card-elevated border-[#D4AF37]/40 bg-[#FDFBF2] p-5">
            <div className="flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-[#B89322]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#1B4332]">
                Temple & Department Announcements
              </h2>
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {announcements.slice(0, 4).map((ann) => (
                <div
                  key={ann.id}
                  className="rounded-xl border border-[#E9D796] bg-white p-4 shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-[#FAF3DC] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#8F6F12]">
                      {ann.category}
                      {ann.department?.name ? ` · ${ann.department.name}` : ''}
                    </span>
                    <span className="text-[11px] text-[#6B7280]">
                      {formatDateShort(ann.publishedAt || ann.createdAt)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-[#1F2937]">{ann.title}</h3>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-[#4B5563]">
                    {ann.content}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Personal KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                My Reports
              </span>
              <ClipboardList className="h-4 w-4 text-[#1B4332]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#1F2937]">{totalReports}</p>
            <p className="mt-0.5 text-[11px] text-[#6B7280]">
              {pendingCount} pending · {inProgressCount} in progress
            </p>
          </div>
          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                My Suggestions
              </span>
              <Lightbulb className="h-4 w-4 text-[#B89322]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#1F2937]">{totalSuggestions}</p>
            <p className="mt-0.5 text-[11px] text-[#6B7280]">
              {acceptedSuggestionsCount} accepted or implemented
            </p>
          </div>
          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Active Action
              </span>
              <Clock className="h-4 w-4 text-[#52796F]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#1F2937]">{inProgressCount}</p>
            <p className="mt-0.5 text-[11px] text-[#6B7280]">
              Reports in department progress
            </p>
          </div>
          <div className="card-elevated p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Resolved Reports
              </span>
              <CheckCircle2 className="h-4 w-4 text-[#16A34A]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[#1F2937]">{resolvedCount}</p>
            <p className="mt-0.5 text-[11px] text-[#6B7280]">Completed community actions</p>
          </div>
        </div>

        {/* Recent Reports & Suggestions */}
        <div className="card-elevated p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EAE6] pb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('reports')}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === 'reports'
                    ? 'bg-[#1B4332] text-white'
                    : 'bg-[#F8FAF8] text-[#4B5563] hover:bg-[#E8F1EC]'
                }`}
              >
                My Reports ({totalReports})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('suggestions')}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeTab === 'suggestions'
                    ? 'bg-[#1B4332] text-white'
                    : 'bg-[#F8FAF8] text-[#4B5563] hover:bg-[#E8F1EC]'
                }`}
              >
                My Suggestions ({totalSuggestions})
              </button>
            </div>

            <Link
              to={activeTab === 'suggestions' ? '/my-reports?tab=suggestions' : '/my-reports'}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline"
            >
              View Full History
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          {isLoading ? (
            <div className="pt-4">
              <CardListSkeleton rows={2} />
            </div>
          ) : error ? (
            <div className="pt-4">
              <ErrorState message={error} onRetry={() => void loadDashboard()} />
            </div>
          ) : activeTab === 'reports' ? (
            recentReports.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-[#1F2937]">
                  You haven&apos;t submitted any reports yet.
                </p>
                <Link
                  to="/submit-report"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white"
                >
                  Submit Your First Report
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[#E5EAE6]">
                {recentReports.map((report) => (
                  <div
                    key={report.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#F2F7F4] px-2 py-0.5 font-mono text-xs font-bold text-[#1B4332]">
                          {report.reportId}
                        </span>
                        <StatusBadge status={report.status} />
                        <PriorityBadge priority={report.priority} />
                      </div>
                      <p className="truncate text-sm font-semibold text-[#1F2937]">
                        {report.title}
                      </p>
                      <p className="text-xs text-[#6B7280]">
                        {report.department?.name} · {report.reportType} ·{' '}
                        {formatDateShort(report.createdAt)}
                      </p>
                      {report.adminRemarks ? (
                        <p className="flex items-center gap-1 text-xs text-[#1B4332]">
                          <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-[#52796F]" />
                          <span className="truncate">Response: {report.adminRemarks}</span>
                        </p>
                      ) : null}
                    </div>
                    <Link
                      to={`/reports/${report.id}`}
                      className="shrink-0 rounded-lg border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2 text-center text-xs font-semibold text-[#1B4332] transition hover:bg-[#E8F1EC]"
                    >
                      Track Status
                    </Link>
                  </div>
                ))}
              </div>
            )
          ) : recentSuggestions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#1F2937]">
                You haven&apos;t submitted any suggestions yet.
              </p>
              <Link
                to="/submit-report?type=Suggestion"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white"
              >
                Submit a Suggestion
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E5EAE6]">
              {recentSuggestions.map((sug) => (
                <div
                  key={sug.id}
                  className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-[#FAF3DC] px-2 py-0.5 font-mono text-xs font-bold text-[#8F6F12]">
                        {sug.suggestionId}
                      </span>
                      <SuggestionStatusBadge status={sug.status} />
                    </div>
                    <p className="truncate text-sm font-semibold text-[#1F2937]">
                      {sug.title}
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      {sug.department?.name} · {formatDateShort(sug.createdAt)}
                    </p>
                    {sug.adminResponse ? (
                      <p className="flex items-center gap-1 text-xs text-[#1B4332]">
                        <MessageSquareText className="h-3.5 w-3.5 shrink-0 text-[#52796F]" />
                        <span className="truncate">Response: {sug.adminResponse}</span>
                      </p>
                    ) : null}
                  </div>
                  <Link
                    to="/my-reports?tab=suggestions"
                    className="shrink-0 rounded-lg border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2 text-center text-xs font-semibold text-[#1B4332] transition hover:bg-[#E8F1EC]"
                  >
                    View Details
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
