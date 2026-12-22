import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileWarning,
  History,
  Lightbulb,
  RefreshCw,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminStatCard } from '@/components/admin/AdminStatCard';
import { ErrorState } from '@/components/common/ErrorState';
import { PageLoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { useAuth } from '@/contexts/AuthContext';
import { fetchAdminDashboardStats } from '@/services/adminService';
import type { AdminDashboardStats } from '@/types/api';
import { formatAppError } from '@/utils/errors';
import { formatDateShort, formatDateTime } from '@/utils/format';

export function AdminDashboard() {
  const { hasPermission, isSuperAdmin } = useAuth();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const statsRes = await fetchAdminDashboardStats();
      setStats(statsRes);
    } catch (err) {
      setError(formatAppError(err, 'Failed to load admin dashboard.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const statusChartData = stats
    ? [
        { name: 'Submitted', count: stats.summary.submittedReports },
        { name: 'Pending', count: stats.summary.pendingReports },
        { name: 'In Progress', count: stats.summary.inProgressReports },
        { name: 'Resolved', count: stats.summary.resolvedReports },
        { name: 'Rejected', count: stats.summary.rejectedReports },
        { name: 'Reopened', count: stats.summary.reopenedReports },
      ]
    : [];

  const topDepartments = stats
    ? stats.byDepartment.filter((d) => d.totalCount > 0).slice(0, 8)
    : [];

  return (
    <AdminLayout
      title="Admin Overview"
      subtitle="Live portal summary, attention queue, departmental volume, and recent activities"
      actions={
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAE6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#F2F7F4]"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      }
    >
      {isLoading ? (
        <PageLoadingSkeleton />
      ) : error || !stats ? (
        <ErrorState
          title="Dashboard Unavailable"
          message={error ?? 'Could not load dashboard metrics.'}
          onRetry={() => void loadDashboard()}
        />
      ) : (
        <div className="space-y-6">
          {/* Primary Overview KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminStatCard
              label="Total Users"
              value={stats.summary.totalUsers}
              helper={`${stats.summary.activeUsers} active community members`}
              icon={Users}
              tone="forest"
            />
            <AdminStatCard
              label="Total Reports"
              value={stats.summary.totalReports}
              helper={`${stats.summary.urgentReports} active urgent · Avg ${stats.summary.avgResolutionHours} hrs`}
              icon={ClipboardList}
              tone="sage"
            />
            <AdminStatCard
              label="Total Suggestions"
              value={stats.summary.totalSuggestions}
              helper={`${stats.summary.suggestionBreakdown.acceptanceRate}% accepted/implemented`}
              icon={Lightbulb}
              tone="gold"
            />
            <AdminStatCard
              label="Pending Reports"
              value={
                stats.summary.submittedReports +
                stats.summary.pendingReports +
                stats.summary.reopenedReports
              }
              helper={`${stats.summary.submittedReports} new · ${stats.summary.pendingReports} pending · ${stats.summary.reopenedReports} reopened`}
              icon={FileWarning}
              tone="gold"
            />
            <AdminStatCard
              label="In Progress Reports"
              value={stats.summary.inProgressReports}
              helper="Actively handled by departments"
              icon={Clock}
              tone="sage"
            />
            <AdminStatCard
              label="Resolved Reports"
              value={stats.summary.resolvedReports}
              helper="Completed & resolved issues"
              icon={CheckCircle2}
              tone="success"
            />
            <AdminStatCard
              label="Rejected Reports"
              value={stats.summary.rejectedReports}
              helper={`${stats.summary.archivedReports} archived in records`}
              icon={XCircle}
              tone="danger"
            />
            <AdminStatCard
              label="Active Urgent"
              value={stats.summary.urgentReports}
              helper={`${stats.summary.totalUrgent} total urgent logged`}
              icon={AlertTriangle}
              tone="danger"
            />
          </div>

          {/* Interactive Charts Row */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card-elevated p-5 lg:col-span-7">
              <h2 className="text-sm font-bold text-[#1F2937]">
                30-Day Submission & Resolution Activity
              </h2>
              <p className="text-xs text-[#6B7280]">
                Daily comparison of incoming reports and completed resolutions
              </p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.trend30d}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE6" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#6B7280' }}
                      minTickGap={24}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E5EAE6',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="submitted"
                      name="Submitted"
                      stroke="#1B4332"
                      fill="#1B4332"
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#D4AF37"
                      fill="#D4AF37"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card-elevated p-5 lg:col-span-5">
              <h2 className="text-sm font-bold text-[#1F2937]">Reports by Status</h2>
              <p className="text-xs text-[#6B7280]">
                Distribution across report lifecycle stages
              </p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={statusChartData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE6" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#6B7280' }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={96}
                      tick={{ fontSize: 11, fill: '#1F2937' }}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E5EAE6',
                        fontSize: '12px',
                      }}
                    />
                    <Bar
                      dataKey="count"
                      name="Reports"
                      fill="#52796F"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Department Chart + Reports Requiring Attention */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card-elevated p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#1F2937]">
                    Department-Wise Volume
                  </h2>
                  <p className="text-xs text-[#6B7280]">Total vs open department workload</p>
                </div>
                {isSuperAdmin || hasPermission('manageDepartments') ? (
                  <Link
                    to="/admin/departments"
                    className="text-xs font-semibold text-[#1B4332] hover:underline"
                  >
                    Manage
                  </Link>
                ) : null}
              </div>

              {topDepartments.length === 0 ? (
                <div className="flex h-64 items-center justify-center text-xs text-[#6B7280]">
                  No reports recorded yet.
                </div>
              ) : (
                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topDepartments}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE6" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 10, fill: '#6B7280' }}
                        interval={0}
                        angle={-20}
                        textAnchor="end"
                        height={55}
                      />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #E5EAE6',
                          fontSize: '12px',
                        }}
                      />
                      <Bar
                        dataKey="totalCount"
                        name="Total"
                        fill="#1B4332"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="openCount"
                        name="Open"
                        fill="#D4AF37"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card-elevated p-5 lg:col-span-7">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#1F2937]">
                    Reports Requiring Attention
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Highest priority open & newly submitted reports
                  </p>
                </div>
                {isSuperAdmin || hasPermission('manageReports') ? (
                  <Link
                    to="/admin/reports"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline"
                  >
                    View All Reports
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
              </div>

              {stats.attentionReports.length === 0 ? (
                <div className="py-16 text-center text-xs text-[#6B7280]">
                  All urgent and pending reports are currently cleared.
                </div>
              ) : (
                <div className="mt-4 divide-y divide-[#E5EAE6]">
                  {stats.attentionReports.map((r) => {
                    const submitter = typeof r.user === 'object' ? r.user : null;
                    return (
                      <div
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#1B4332]">
                              {r.reportId}
                            </span>
                            <StatusBadge status={r.status} />
                            <PriorityBadge priority={r.priority} />
                          </div>
                          <p className="mt-1 truncate text-xs font-semibold text-[#1F2937]">
                            {r.title || 'Community Report'}
                          </p>
                          <p className="truncate text-xs text-[#4B5563]">
                            <strong>{r.department?.name}</strong> ·{' '}
                            {submitter?.fullName ?? 'Member'} ·{' '}
                            {formatDateShort(r.createdAt)}
                          </p>
                        </div>
                        {isSuperAdmin || hasPermission('manageReports') ? (
                          <Link
                            to={`/admin/reports?open=${r.id}`}
                            className="rounded-lg border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-1.5 text-xs font-semibold text-[#1B4332] transition hover:bg-[#E8F1EC]"
                          >
                            Review
                          </Link>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Recent Portal Activities */}
          <div className="card-elevated p-5">
            <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#52796F]" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold text-[#1F2937]">Recent Activities</h2>
                  <p className="text-xs text-[#6B7280]">
                    Latest audit events across reports, suggestions, departments, and users
                  </p>
                </div>
              </div>
              {isSuperAdmin || hasPermission('viewActivityLogs') ? (
                <Link
                  to="/admin/activity-logs"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332] hover:underline"
                >
                  Full Activity Log
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>

            {stats.recentActivities.length === 0 ? (
              <p className="py-10 text-center text-xs text-[#6B7280]">
                No administrative activities logged yet.
              </p>
            ) : (
              <div className="mt-3 grid gap-2.5 md:grid-cols-2">
                {stats.recentActivities.slice(0, 8).map((act) => (
                  <div
                    key={act.id}
                    className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#1F2937]">{act.action}</span>
                      <span className="text-[11px] text-[#6B7280]">
                        {formatDateTime(act.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#4B5563]">
                      <span className="rounded bg-[#E8F1EC] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1B4332]">
                        {act.entityLabel}
                      </span>{' '}
                      · By {act.actorName}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
