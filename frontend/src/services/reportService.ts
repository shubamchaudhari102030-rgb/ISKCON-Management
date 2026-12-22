import { apiRequest } from '@/lib/apiClient';
import type {
  DepartmentAssignedReport,
  Report,
  ReportAttachment,
  ReportPriority,
  ReportStatus,
  ReportTimelineEntry,
  ReportType,
} from '@/types/api';
import { formatAppError } from '@/utils/errors';

export interface SubmitReportPayload {
  departmentId: string;
  reportType: ReportType;
  title: string;
  description: string;
  priority: ReportPriority;
  anonymous: boolean;
  attachments: File[];
}

export interface SubmitReportResult {
  report: Report;
  attachmentWarnings: string[];
}

export interface MyReportsQuery {
  page: number;
  pageSize: number;
  search?: string;
  status?: ReportStatus | 'ALL';
  departmentId?: string | 'ALL';
  sortOrder?: 'desc' | 'asc';
}

export async function submitReport(
  payload: SubmitReportPayload
): Promise<SubmitReportResult> {
  const res = await apiRequest<{ report: Report }>('/reports', {
    method: 'POST',
    body: {
      departmentId: payload.departmentId,
      reportType: payload.reportType,
      title: payload.title.trim(),
      description: payload.description.trim(),
      priority: payload.priority,
      anonymous: payload.anonymous,
    },
  });

  const attachmentWarnings: string[] = [];

  if (payload.attachments.length > 0) {
    const formData = new FormData();
    for (const file of payload.attachments) {
      formData.append('attachments', file);
    }

    try {
      const uploadRes = await apiRequest<{ attachments: ReportAttachment[] }>(
        `/reports/${res.report.id}/attachments`,
        {
          method: 'POST',
          body: formData,
          isFormData: true,
        }
      );
      res.report.attachments = uploadRes.attachments;
    } catch (err) {
      attachmentWarnings.push(
        formatAppError(err, 'Supporting attachments failed to upload.')
      );
    }
  }

  return {
    report: res.report,
    attachmentWarnings,
  };
}

export async function fetchMyReports(queryParams: MyReportsQuery): Promise<{
  reports: Report[];
  totalCount: number;
}> {
  const params = new URLSearchParams();
  params.set('page', String(queryParams.page));
  params.set('pageSize', String(queryParams.pageSize));
  params.set('sortOrder', queryParams.sortOrder ?? 'desc');
  if (queryParams.search?.trim()) params.set('search', queryParams.search.trim());
  if (queryParams.status && queryParams.status !== 'ALL') {
    params.set('status', queryParams.status);
  }
  if (queryParams.departmentId && queryParams.departmentId !== 'ALL') {
    params.set('departmentId', queryParams.departmentId);
  }

  return apiRequest<{ reports: Report[]; totalCount: number }>(
    `/reports/my?${params.toString()}`
  );
}

export async function fetchReportDetails(reportId: string): Promise<{
  report: Report;
  timeline: ReportTimelineEntry[];
}> {
  return apiRequest<{ report: Report; timeline: ReportTimelineEntry[] }>(
    `/reports/${reportId}`
  );
}

export async function getAttachmentSignedUrl(
  reportId: string,
  attachmentId: string
): Promise<string> {
  const res = await apiRequest<{ signedUrl: string }>(
    `/reports/${reportId}/attachments/${attachmentId}/signed-url`
  );
  return res.signedUrl;
}

export async function fetchDepartmentAssignedReports(): Promise<
  DepartmentAssignedReport[]
> {
  const res = await apiRequest<{ reports: DepartmentAssignedReport[] }>(
    '/reports/department-queue'
  );
  return res.reports ?? [];
}
