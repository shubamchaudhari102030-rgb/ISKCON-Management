import { apiRequest } from '@/lib/apiClient';
import type {
  ActivityEntityType,
  ActivityLogWithDetails,
  AdminDashboardStats,
  AdminPermissions,
  AdminUserWithCounts,
  Department,
  DepartmentWithCounts,
  DirectoryMember,
  PortalSettings,
  Report,
  ReportModerationFlag,
  ReportPriority,
  ReportStatus,
  ReportType,
  Suggestion,
  UserProfile,
} from '@/types/api';

export interface AdminReportsFilter {
  page: number;
  pageSize: number;
  search?: string;
  departmentId?: string | 'ALL';
  status?: ReportStatus | 'ALL';
  priority?: ReportPriority | 'ALL';
  reportType?: ReportType | 'ALL';
  startDate?: string;
  endDate?: string;
  showArchived?: boolean;
}

export interface AdminUpdateReportPayload {
  reportId: string;
  status?: ReportStatus;
  priority?: ReportPriority;
  departmentId?: string;
  assignedTo?: string | null;
  adminRemarks?: string | null;
  internalRemarks?: string | null;
  moderationFlag?: ReportModerationFlag;
  isArchived?: boolean;
  actionNote?: string;
}

export async function fetchAdminDashboardStats(): Promise<AdminDashboardStats> {
  return apiRequest<AdminDashboardStats>('/admin/stats');
}

export async function fetchAdminDirectory(): Promise<DirectoryMember[]> {
  const res = await apiRequest<{ members: DirectoryMember[] }>('/admin/directory');
  return res.members ?? [];
}

export async function fetchAllReports(filters: AdminReportsFilter): Promise<{
  reports: Report[];
  totalCount: number;
}> {
  const params = new URLSearchParams();
  params.set('page', String(filters.page));
  params.set('pageSize', String(filters.pageSize));
  params.set('showArchived', filters.showArchived ? 'true' : 'false');

  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.departmentId && filters.departmentId !== 'ALL') {
    params.set('departmentId', filters.departmentId);
  }
  if (filters.status && filters.status !== 'ALL') {
    params.set('status', filters.status);
  }
  if (filters.priority && filters.priority !== 'ALL') {
    params.set('priority', filters.priority);
  }
  if (filters.reportType && filters.reportType !== 'ALL') {
    params.set('reportType', filters.reportType);
  }
  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);

  return apiRequest<{ reports: Report[]; totalCount: number }>(
    `/admin/reports?${params.toString()}`
  );
}

export async function updateAdminReport(
  payload: AdminUpdateReportPayload
): Promise<Report> {
  const { reportId, ...body } = payload;
  const res = await apiRequest<{ report: Report }>(`/admin/reports/${reportId}`, {
    method: 'PATCH',
    body,
  });
  return res.report;
}

export async function fetchDepartmentsWithCounts(): Promise<DepartmentWithCounts[]> {
  const res = await apiRequest<{ departments: DepartmentWithCounts[] }>(
    '/admin/departments'
  );
  return res.departments ?? [];
}

export async function fetchDepartmentReportsAdmin(departmentId: string): Promise<{
  department: Department;
  reports: Report[];
  suggestions: Suggestion[];
}> {
  return apiRequest(`/admin/departments/${departmentId}/reports`);
}

export async function createDepartment(input: {
  name: string;
  description: string;
  inChargeId?: string | null;
  isActive: boolean;
}): Promise<void> {
  await apiRequest('/admin/departments', {
    method: 'POST',
    body: {
      name: input.name.trim(),
      description: input.description.trim(),
      inChargeId: input.inChargeId || null,
      isActive: input.isActive,
    },
  });
}

export async function updateDepartment(
  id: string,
  input: {
    name?: string;
    description?: string;
    inChargeId?: string | null;
    isActive?: boolean;
  }
): Promise<void> {
  await apiRequest(`/admin/departments/${id}`, {
    method: 'PATCH',
    body: input,
  });
}

export async function fetchAdminUsers(): Promise<AdminUserWithCounts[]> {
  const res = await apiRequest<{ users: AdminUserWithCounts[] }>('/admin/users');
  return res.users ?? [];
}

export async function fetchUserSubmissionHistory(userId: string): Promise<{
  user: UserProfile;
  reports: Report[];
  suggestions: Suggestion[];
}> {
  return apiRequest(`/admin/users/${userId}/history`);
}

export async function manageAdminUser(params: {
  userId: string;
  isActive: boolean;
}): Promise<void> {
  await apiRequest(`/admin/users/${params.userId}`, {
    method: 'PATCH',
    body: { isActive: params.isActive },
  });
}

export async function fetchAdminsList(): Promise<UserProfile[]> {
  const res = await apiRequest<{ admins: UserProfile[] }>('/admin/admins');
  return res.admins ?? [];
}

export async function createAdminAccount(input: {
  fullName: string;
  email: string;
  password: string;
  permissions: Partial<AdminPermissions>;
  isActive: boolean;
}): Promise<UserProfile> {
  const res = await apiRequest<{ admin: UserProfile }>('/admin/admins', {
    method: 'POST',
    body: input,
  });
  return res.admin;
}

export async function updateAdminAccount(
  adminId: string,
  input: {
    isActive?: boolean;
    permissions?: Partial<AdminPermissions>;
    role?: 'admin' | 'super_admin';
  }
): Promise<UserProfile> {
  const res = await apiRequest<{ admin: UserProfile }>(`/admin/admins/${adminId}`, {
    method: 'PATCH',
    body: input,
  });
  return res.admin;
}

export async function fetchRecentActivityLogs(
  options: number | { limit?: number; entityType?: ActivityEntityType | 'ALL' } = 50
): Promise<ActivityLogWithDetails[]> {
  const limit = typeof options === 'number' ? options : (options.limit ?? 50);
  const entityType = typeof options === 'number' ? 'ALL' : (options.entityType ?? 'ALL');
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (entityType && entityType !== 'ALL') {
    params.set('entityType', entityType);
  }
  const res = await apiRequest<{ logs: ActivityLogWithDetails[] }>(
    `/admin/activity-logs?${params.toString()}`
  );
  return res.logs ?? [];
}

export async function updatePortalSettings(values: {
  portalName: string;
  contactEmail: string;
  contactPhone: string;
  officeHours: string;
  communityNotice: string;
  allowAnonymousReporting: boolean;
}): Promise<PortalSettings> {
  const res = await apiRequest<{ settings: PortalSettings }>('/admin/settings', {
    method: 'PUT',
    body: values,
  });
  return res.settings;
}
