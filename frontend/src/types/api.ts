export type UserRole = 'user' | 'admin' | 'super_admin';

export interface AdminPermissions {
  manageReports: boolean;
  manageSuggestions: boolean;
  manageDepartments: boolean;
  manageUsers: boolean;
  manageAnnouncements: boolean;
  viewAnalytics: boolean;
  viewActivityLogs: boolean;
  manageSettings: boolean;
}

export type AdminPermissionKey = keyof AdminPermissions;

export type ReportType =
  | 'Department Problem'
  | 'Suggestion'
  | 'Personal Problem'
  | 'Maintenance'
  | 'Other';

export type ReportPriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type ReportStatus =
  | 'Submitted'
  | 'Pending'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected'
  | 'Reopened'
  | 'Archived';

export type ReportModerationFlag = 'None' | 'Duplicate' | 'Inappropriate';

export type SuggestionStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Accepted'
  | 'Rejected'
  | 'Implemented';

export type AnnouncementCategory =
  | 'General'
  | 'Department'
  | 'Maintenance'
  | 'Event'
  | 'Urgent';

export type ActivityEntityType =
  | 'report'
  | 'suggestion'
  | 'department'
  | 'user'
  | 'announcement'
  | 'admin'
  | 'settings';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  authProvider: 'local' | 'google';
  role: UserRole;
  permissions?: AdminPermissions;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  name: string;
  description: string;
  inCharge: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentWithCounts {
  id: string;
  name: string;
  description: string;
  inChargeId: string | null;
  inChargeName: string | null;
  inChargeEmail: string | null;
  isActive: boolean;
  totalReports: number;
  openReports: number;
  resolvedReports: number;
  resolutionRate: number;
  avgResolutionHours: number;
  totalSuggestions: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReportAttachment {
  id: string;
  report: string;
  uploadedBy: string;
  fileName: string;
  storageProvider: 'cloudinary' | 'local';
  fileType: 'image/jpeg' | 'image/png' | 'application/pdf';
  fileSize: number;
  createdAt: string;
}

export interface Report {
  id: string;
  reportId: string;
  user:
    | string
    | {
        id?: string;
        _id?: string;
        fullName: string;
        email: string;
      };
  department: {
    id?: string;
    _id?: string;
    name: string;
    isActive?: boolean;
  } | null;
  reportType: ReportType;
  title: string;
  description: string;
  priority: ReportPriority;
  anonymous: boolean;
  status: ReportStatus;
  adminRemarks: string | null;
  internalRemarks?: string | null;
  moderationFlag?: ReportModerationFlag;
  assignedTo:
    | {
        id?: string;
        _id?: string;
        fullName: string;
        email: string;
      }
    | string
    | null;
  isArchived: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  attachments?: ReportAttachment[];
}

export interface Suggestion {
  id: string;
  suggestionId: string;
  user:
    | string
    | {
        id?: string;
        _id?: string;
        fullName: string;
        email: string;
      };
  department: {
    id?: string;
    _id?: string;
    name: string;
    isActive?: boolean;
  } | null;
  title: string;
  description: string;
  anonymous: boolean;
  status: SuggestionStatus;
  adminResponse: string | null;
  internalRemarks?: string | null;
  reviewedBy?:
    | {
        id?: string;
        _id?: string;
        fullName: string;
        email: string;
      }
    | string
    | null;
  reviewedAt: string | null;
  implementedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: AnnouncementCategory;
  department: {
    id?: string;
    _id?: string;
    name: string;
  } | null;
  isPublished: boolean;
  publishedAt: string | null;
  createdBy?:
    | {
        id?: string;
        fullName: string;
        email: string;
      }
    | string;
  updatedBy?:
    | {
        id?: string;
        fullName: string;
        email: string;
      }
    | string
    | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReportTimelineEntry {
  id: string;
  reportId: string;
  action: string;
  oldValue: string | null;
  newValue: string | null;
  remarks?: string | null;
  actorLabel: string;
  createdAt: string;
}

export interface ActivityLogWithDetails {
  id: string;
  entityType: ActivityEntityType;
  entityId: string | null;
  entityLabel: string;
  action: string;
  oldValue: string | null;
  newValue: string | null;
  remarks: string | null;
  actorId: string | null;
  actorName: string;
  actorEmail: string | null;
  actorRole: UserRole | null;
  createdAt: string;
}

export interface PortalSettings {
  id?: string;
  portalName: string;
  contactEmail: string;
  contactPhone: string;
  officeHours: string;
  communityNotice: string;
  allowAnonymousReporting: boolean;
  updatedAt?: string;
}

export interface TrendPoint {
  date: string;
  label: string;
  submitted: number;
  resolved: number;
}

export interface AdminDashboardStats {
  summary: {
    totalUsers: number;
    activeUsers: number;
    totalReports: number;
    submittedReports: number;
    pendingReports: number;
    inProgressReports: number;
    resolvedReports: number;
    rejectedReports: number;
    reopenedReports: number;
    archivedReports: number;
    urgentReports: number;
    totalUrgent: number;
    avgResolutionHours: number;
    totalSuggestions: number;
    suggestionBreakdown: {
      submitted: number;
      underReview: number;
      accepted: number;
      rejected: number;
      implemented: number;
      acceptanceRate: number;
    };
  };
  byDepartment: Array<{
    id: string;
    name: string;
    isActive: boolean;
    inChargeName: string | null;
    totalCount: number;
    openCount: number;
    resolvedCount: number;
    urgentCount: number;
    resolutionRate: number;
    avgResolutionHours: number;
    totalSuggestions: number;
  }>;
  trend30d: TrendPoint[];
  weeklyTrend: TrendPoint[];
  monthlyTrend: TrendPoint[];
  byPriority: Array<{
    priority: ReportPriority;
    count: number;
  }>;
  attentionReports: Report[];
  recentActivities: ActivityLogWithDetails[];
}

export interface AdminUserWithCounts extends UserProfile {
  reportCount: number;
  openReportCount: number;
  suggestionCount: number;
}

export interface DirectoryMember {
  id: string;
  fullName: string;
  role: UserRole;
}

export interface DepartmentAssignedReport {
  id: string;
  reportId: string;
  departmentId: string;
  departmentName: string;
  reportType: ReportType;
  title: string;
  description: string;
  priority: ReportPriority;
  anonymous: boolean;
  status: ReportStatus;
  adminRemarks: string | null;
  submitterDisplay: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export type NotificationType =
  | 'report_status'
  | 'report_remark'
  | 'suggestion_status'
  | 'announcement'
  | 'system';

export interface AppNotification {
  id: string;
  user: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}
