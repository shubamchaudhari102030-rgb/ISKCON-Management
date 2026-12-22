import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  Lightbulb,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { AdminStatCard } from '@/components/admin/AdminStatCard';
import { ErrorState } from '@/components/common/ErrorState';
import { PageLoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { fetchAdminDashboardStats } from '@/services/adminService';
import type { AdminDashboardStats } from '@/types/api';
import { formatAppError } from '@/utils/errors';
import { sanitizeCsvCell } from '@/utils/format';

const PRIORITY_COLORS: Record<string, string> = {
  Low: '#64748B',
  Medium: '#52796F',
  High: '#D4AF37',
  Urgent: '#DC2626',
};

export function AdminAnalytics() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [timeframe, setTimeframe] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchAdminDashboardStats();
      setStats(res);
    } catch (err) {
      setError(formatAppError(err, 'Failed to load analytics.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const totalReports = stats?.summary.totalReports ?? 0;
  const completedCount = stats?.summary.resolvedReports ?? 0;
  const resolutionRate =
    totalReports > 0 ? Math.round((completedCount / totalReports) * 100) : 0;

  const trendData = !stats
    ? []
    : timeframe === 'weekly'
      ? stats.weeklyTrend
      : timeframe === 'monthly'
        ? stats.monthlyTrend
        : stats.trend30d;

  const suggestionChartData = stats
    ? [
        { name: 'Submitted', count: stats.summary.suggestionBreakdown.submitted },
        { name: 'Under Review', count: stats.summary.suggestionBreakdown.underReview },
        { name: 'Accepted', count: stats.summary.suggestionBreakdown.accepted },
        { name: 'Implemented', count: stats.summary.suggestionBreakdown.implemented },
        { name: 'Rejected', count: stats.summary.suggestionBreakdown.rejected },
      ]
    : [];

  const exportAnalyticsCsv = () => {
    if (!stats) return;
    const headers = [
      'Department',
      'Active',
      'Total Reports',
      'Open Reports',
      'Resolved Reports',
      'Resolution Rate %',
      'Avg Resolution Hours',
      'Active Urgent',
      'Total Suggestions',
    ];
    const rows = stats.byDepartment.map((d) =>
      [
        d.name,
        d.isActive ? 'Yes' : 'No',
        d.totalCount,
        d.openCount,
        d.resolvedCount,
        `${d.resolutionRate}%`,
        d.avgResolutionHours,
        d.urgentCount,
        d.totalSuggestions,
      ]
        .map(sanitizeCsvCell)
        .join(',')
    );
    const summarySection = [
      '',
      'Summary Metric,Value',
      `Total Users,${stats.summary.totalUsers}`,
      `Total Reports,${stats.summary.totalReports}`,
      `Resolved Reports,${stats.summary.resolvedReports}`,
      `Pending Reports,${stats.summary.submittedReports + stats.summary.pendingReports}`,
      `Avg Resolution Hours,${stats.summary.avgResolutionHours}`,
      `Total Suggestions,${stats.summary.totalSuggestions}`,
      `Suggestion Acceptance Rate,${stats.summary.suggestionBreakdown.acceptanceRate}%`,
    ];

    const csv = [
      headers.map(sanitizeCsvCell).join(','),
      ...rows,
      ...summarySection,
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iskcon-voice-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Analytics report exported to CSV.');
  };

  return (
    <AdminLayout
      title="Report & Suggestion Analytics"
      subtitle="Daily, weekly, and monthly trends, resolution velocity, suggestion acceptance, and exports"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!stats}
            onClick={exportAnalyticsCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAE6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#F2F7F4] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export Analytics CSV
          </button>
          <button
            type="button"
            onClick={() => void loadAnalytics()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAE6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#F2F7F4]"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </button>
        </div>
      }
    >
      {isLoading ? (
        <PageLoadingSkeleton />
      ) : error || !stats ? (
        <ErrorState
          message={error ?? 'Analytics unavailable.'}
          onRetry={() => void loadAnalytics()}
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <AdminStatCard
              label="Resolution Rate"
              value={`${resolutionRate}%`}
              helper={`${completedCount} resolved vs ${stats.summary.submittedReports + stats.summary.pendingReports + stats.summary.reopenedReports} pending`}
              icon={CheckCircle2}
              tone="success"
            />
            <AdminStatCard
              label="Avg Resolution Time"
              value={`${stats.summary.avgResolutionHours} hrs`}
              helper="Across resolved reports"
              icon={Clock}
              tone="forest"
            />
            <AdminStatCard
              label="Suggestion Acceptance"
              value={`${stats.summary.suggestionBreakdown.acceptanceRate}%`}
              helper={`${stats.summary.suggestionBreakdown.accepted + stats.summary.suggestionBreakdown.implemented} of ${stats.summary.totalSuggestions} accepted/implemented`}
              icon={Lightbulb}
              tone="gold"
            />
            <AdminStatCard
              label="Active Urgent"
              value={stats.summary.urgentReports}
              helper={`${stats.summary.totalUrgent} total urgent`}
              icon={AlertCircle}
              tone="danger"
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card-elevated p-5 lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#1F2937]">
                    Submission & Resolution Volume
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Compare incoming vs resolved volume over time
                  </p>
                </div>
                <div className="inline-flex rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-1 text-xs font-semibold">
                  {(['daily', 'weekly', 'monthly'] as const).map((tf) => (
                    <button
                      key={tf}
                      type="button"
                      onClick={() => setTimeframe(tf)}
                      className={`rounded-lg px-3 py-1 capitalize transition ${
                        timeframe === tf
                          ? 'bg-[#1B4332] text-white'
                          : 'text-[#6B7280] hover:text-[#1F2937]'
                      }`}
                    >
                      {tf}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE6" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#6B7280' }}
                      minTickGap={16}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E5EAE6',
                        fontSize: '12px',
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="submitted"
                      name="Submitted"
                      stroke="#1B4332"
                      strokeWidth={2.5}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#D4AF37"
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card-elevated p-5 lg:col-span-4">
              <h2 className="text-sm font-bold text-[#1F2937]">Priority Breakdown</h2>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.byPriority}
                      dataKey="count"
                      nameKey="priority"
                      cx="50%"
                      cy="45%"
                      innerRadius={52}
                      outerRadius={84}
                      paddingAngle={3}
                    >
                      {stats.byPriority.map((entry) => (
                        <Cell
                          key={entry.priority}
                          fill={PRIORITY_COLORS[entry.priority] ?? '#52796F'}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="card-elevated p-5 lg:col-span-5">
              <h2 className="text-sm font-bold text-[#1F2937]">
                Suggestion Acceptance Statistics
              </h2>
              <p className="text-xs text-[#6B7280]">
                Outcomes across {stats.summary.totalSuggestions} community suggestions
              </p>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={suggestionChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE6" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6B7280' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Suggestions"
                      fill="#D4AF37"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card-elevated p-5 lg:col-span-7">
              <h2 className="text-sm font-bold text-[#1F2937]">
                Department-Wise Pending vs Resolved Reports
              </h2>
              <div className="mt-4 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.byDepartment.filter((d) => d.totalCount > 0)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE6" />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 10, fill: '#6B7280' }}
                      interval={0}
                      angle={-25}
                      textAnchor="end"
                      height={65}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#6B7280' }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="openCount" name="Pending / Open" stackId="a" fill="#D4AF37" />
                    <Bar
                      dataKey="resolvedCount"
                      name="Resolved"
                      stackId="a"
                      fill="#1B4332"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="card-elevated overflow-hidden p-5">
            <h2 className="text-sm font-bold text-[#1F2937]">
              Department Performance Summary Table
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-[#E5EAE6] bg-[#F8FAF8] font-semibold uppercase tracking-wider text-[#6B7280]">
                  <tr>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Reports</th>
                    <th className="px-4 py-3">Pending</th>
                    <th className="px-4 py-3">Resolved</th>
                    <th className="px-4 py-3">Resolution Rate</th>
                    <th className="px-4 py-3">Avg Hrs</th>
                    <th className="px-4 py-3">Suggestions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE6]">
                  {stats.byDepartment.map((dept) => (
                    <tr key={dept.id} className="hover:bg-[#F8FAF8]">
                      <td className="px-4 py-2.5 font-semibold text-[#1F2937]">
                        {dept.name}
                        {!dept.isActive ? (
                          <span className="ml-2 text-[10px] text-[#6B7280]">(Inactive)</span>
                        ) : null}
                      </td>
                      <td className="px-4 py-2.5">{dept.totalCount}</td>
                      <td className="px-4 py-2.5 font-medium text-[#8F6F12]">
                        {dept.openCount}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-[#16A34A]">
                        {dept.resolvedCount}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-[#1B4332]">
                        {dept.resolutionRate}%
                      </td>
                      <td className="px-4 py-2.5 text-[#4B5563]">
                        {dept.avgResolutionHours}
                      </td>
                      <td className="px-4 py-2.5">{dept.totalSuggestions}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
