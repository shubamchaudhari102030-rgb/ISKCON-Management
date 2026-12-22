import type {
  AdminPermissionKey,
  AnnouncementCategory,
  ReportModerationFlag,
  ReportPriority,
  ReportStatus,
  ReportType,
  SuggestionStatus,
} from '@/types/api';

export const REPORT_TYPES: readonly ReportType[] = [
  'Department Problem',
  'Suggestion',
  'Personal Problem',
  'Maintenance',
  'Other',
] as const;

export const REPORT_PRIORITIES: readonly ReportPriority[] = [
  'Low',
  'Medium',
  'High',
  'Urgent',
] as const;

export const REPORT_STATUSES: readonly ReportStatus[] = [
  'Submitted',
  'Pending',
  'In Progress',
  'Resolved',
  'Rejected',
  'Reopened',
  'Archived',
] as const;

export const REPORT_MODERATION_FLAGS: readonly ReportModerationFlag[] = [
  'None',
  'Duplicate',
  'Inappropriate',
] as const;

export const SUGGESTION_STATUSES: readonly SuggestionStatus[] = [
  'Submitted',
  'Under Review',
  'Accepted',
  'Rejected',
  'Implemented',
] as const;

export const ANNOUNCEMENT_CATEGORIES: readonly AnnouncementCategory[] = [
  'General',
  'Department',
  'Maintenance',
  'Event',
  'Urgent',
] as const;

export const ADMIN_PERMISSION_LABELS: Record<
  AdminPermissionKey,
  { label: string; description: string }
> = {
  manageReports: {
    label: 'Manage Reports',
    description: 'Review, assign, change status, add remarks, reopen & archive reports',
  },
  manageSuggestions: {
    label: 'Manage Suggestions',
    description: 'Review suggestions, respond, accept/reject & track implementation',
  },
  manageDepartments: {
    label: 'Manage Departments',
    description: 'Create, edit, assign in-charges & toggle active departments',
  },
  manageUsers: {
    label: 'Manage Users',
    description: 'View user profiles, submission history & activate/deactivate users',
  },
  manageAnnouncements: {
    label: 'Manage Announcements',
    description: 'Create, edit, publish, unpublish & remove announcements',
  },
  viewAnalytics: {
    label: 'View Analytics',
    description: 'Access detailed analytics, trends & CSV exports',
  },
  viewActivityLogs: {
    label: 'View Activity Logs',
    description: 'Inspect full administrative audit history across the portal',
  },
  manageSettings: {
    label: 'Portal Settings',
    description: 'Update community contact details & global portal settings',
  },
};

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_REPORT = 3;

export const ALLOWED_ATTACHMENT_MIME_TYPES = new Set<string>([
  'image/jpeg',
  'image/png',
  'application/pdf',
]);

export const ALLOWED_ATTACHMENT_EXTENSIONS = new Set<string>([
  'jpg',
  'jpeg',
  'png',
  'pdf',
]);

export const STATUS_STYLES: Record<
  ReportStatus,
  { badge: string; dot: string; description: string }
> = {
  Submitted: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
    description: 'Report received and queued for review.',
  },
  Pending: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    description: 'Reviewed and pending department assignment or action.',
  },
  'In Progress': {
    badge: 'bg-emerald-50 text-[#1B4332] border-emerald-200',
    dot: 'bg-[#52796F]',
    description: 'Concerned department is actively taking action.',
  },
  Resolved: {
    badge: 'bg-green-50 text-[#16A34A] border-green-200',
    dot: 'bg-[#16A34A]',
    description: 'Action completed and issue resolved.',
  },
  Rejected: {
    badge: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
    dot: 'bg-[#DC2626]',
    description: 'Reviewed and closed as rejected with administrator explanation.',
  },
  Reopened: {
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
    dot: 'bg-blue-600',
    description: 'Reopened by administration for follow-up action.',
  },
  Archived: {
    badge: 'bg-stone-100 text-stone-700 border-stone-300',
    dot: 'bg-stone-500',
    description: 'Preserved in archival records.',
  },
};

export const SUGGESTION_STATUS_STYLES: Record<
  SuggestionStatus,
  { badge: string; dot: string }
> = {
  Submitted: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
  },
  'Under Review': {
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
  },
  Accepted: {
    badge: 'bg-emerald-50 text-[#1B4332] border-emerald-200',
    dot: 'bg-[#52796F]',
  },
  Rejected: {
    badge: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
    dot: 'bg-[#DC2626]',
  },
  Implemented: {
    badge: 'bg-green-50 text-[#16A34A] border-green-200',
    dot: 'bg-[#16A34A]',
  },
};

export const PRIORITY_STYLES: Record<
  ReportPriority,
  { badge: string; ring: string; helper: string }
> = {
  Low: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    ring: 'border-slate-400',
    helper: 'Minor observation or general non-urgent feedback',
  },
  Medium: {
    badge: 'bg-[#EBF2F0] text-[#3F5E56] border-[#D3E2DD]',
    ring: 'border-[#52796F]',
    helper: 'Standard departmental issue or routine maintenance',
  },
  High: {
    badge: 'bg-[#FAF3DC] text-[#8F6F12] border-[#E9D796]',
    ring: 'border-[#D4AF37]',
    helper: 'Affects daily seva, devotees, or temple operations',
  },
  Urgent: {
    badge: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
    ring: 'border-[#DC2626]',
    helper: 'Safety, health, water, deity service, or critical emergency',
  },
};
