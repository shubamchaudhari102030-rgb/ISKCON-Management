import { z } from 'zod';
import {
  ACTIVITY_ENTITY_TYPES,
  ANNOUNCEMENT_CATEGORIES,
  REPORT_MODERATION_FLAGS,
  REPORT_PRIORITIES,
  REPORT_STATUSES,
  REPORT_TYPES,
  SUGGESTION_STATUSES,
} from './constants.js';

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier format.');

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120, 'Full name must be 120 characters or fewer.'),
  email: z.string().trim().email('Please provide a valid email address.').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(72, 'Password must be 72 characters or fewer.')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').toLowerCase(),
  password: z.string().min(1, 'Password is required.'),
});

export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120, 'Full name must be 120 characters or fewer.'),
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(72, 'New password must be 72 characters or fewer.')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please provide a valid email address.').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20, 'Invalid or missing password reset token.'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters.')
    .max(72, 'New password must be 72 characters or fewer.')
    .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.'),
});

export const createReportSchema = z.object({
  departmentId: objectIdSchema,
  reportType: z.enum(REPORT_TYPES, { message: 'Invalid report type.' }),
  title: z
    .string()
    .trim()
    .min(4, 'Report title must be at least 4 characters.')
    .max(150, 'Report title must be 150 characters or fewer.'),
  description: z
    .string()
    .trim()
    .min(15, 'Description must be at least 15 characters.')
    .max(5000, 'Description must be 5000 characters or fewer.'),
  priority: z.enum(REPORT_PRIORITIES).default('Medium'),
  anonymous: z.boolean().default(false),
});

export const myReportsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(8),
  search: z.string().trim().max(120).optional(),
  status: z.union([z.literal('ALL'), z.enum(REPORT_STATUSES)]).optional(),
  departmentId: z.union([z.literal('ALL'), objectIdSchema]).optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const adminReportsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().trim().max(120).optional(),
  departmentId: z.union([z.literal('ALL'), objectIdSchema]).optional(),
  status: z.union([z.literal('ALL'), z.enum(REPORT_STATUSES)]).optional(),
  priority: z.union([z.literal('ALL'), z.enum(REPORT_PRIORITIES)]).optional(),
  reportType: z.union([z.literal('ALL'), z.enum(REPORT_TYPES)]).optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  showArchived: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export const adminUpdateReportSchema = z.object({
  status: z.enum(REPORT_STATUSES).optional(),
  priority: z.enum(REPORT_PRIORITIES).optional(),
  departmentId: objectIdSchema.optional(),
  assignedTo: objectIdSchema.nullable().optional(),
  adminRemarks: z.string().trim().max(3000).nullable().optional(),
  internalRemarks: z.string().trim().max(3000).nullable().optional(),
  moderationFlag: z.enum(REPORT_MODERATION_FLAGS).optional(),
  isArchived: z.boolean().optional(),
  actionNote: z.string().trim().max(500).optional(),
});

export const createSuggestionSchema = z.object({
  departmentId: objectIdSchema,
  title: z
    .string()
    .trim()
    .min(4, 'Suggestion title must be at least 4 characters.')
    .max(150, 'Suggestion title must be 150 characters or fewer.'),
  description: z
    .string()
    .trim()
    .min(15, 'Description must be at least 15 characters.')
    .max(5000, 'Description must be 5000 characters or fewer.'),
  anonymous: z.boolean().default(false),
});

export const mySuggestionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
  status: z.union([z.literal('ALL'), z.enum(SUGGESTION_STATUSES)]).optional(),
  departmentId: z.union([z.literal('ALL'), objectIdSchema]).optional(),
  search: z.string().trim().max(120).optional(),
});

export const adminSuggestionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(15),
  status: z.union([z.literal('ALL'), z.enum(SUGGESTION_STATUSES)]).optional(),
  departmentId: z.union([z.literal('ALL'), objectIdSchema]).optional(),
  search: z.string().trim().max(120).optional(),
});

export const adminUpdateSuggestionSchema = z.object({
  status: z.enum(SUGGESTION_STATUSES).optional(),
  departmentId: objectIdSchema.optional(),
  adminResponse: z.string().trim().max(3000).nullable().optional(),
  internalRemarks: z.string().trim().max(3000).nullable().optional(),
});

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  content: z.string().trim().min(10).max(4000),
  category: z.enum(ANNOUNCEMENT_CATEGORIES).default('General'),
  departmentId: objectIdSchema.nullable().optional(),
  isPublished: z.boolean().default(false),
});

export const updateAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(160).optional(),
  content: z.string().trim().min(10).max(4000).optional(),
  category: z.enum(ANNOUNCEMENT_CATEGORIES).optional(),
  departmentId: objectIdSchema.nullable().optional(),
  isPublished: z.boolean().optional(),
});

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).default(''),
  inChargeId: objectIdSchema.nullable().optional(),
  isActive: z.boolean().default(true),
});

export const updateDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(500).optional(),
  inChargeId: objectIdSchema.nullable().optional(),
  isActive: z.boolean().optional(),
});

export const adminManageUserSchema = z.object({
  isActive: z.boolean({ message: 'Provide account active state (isActive).' }),
});

export const adminPermissionsSchema = z.object({
  manageReports: z.boolean().optional(),
  manageSuggestions: z.boolean().optional(),
  manageDepartments: z.boolean().optional(),
  manageUsers: z.boolean().optional(),
  manageAnnouncements: z.boolean().optional(),
  viewAnalytics: z.boolean().optional(),
  viewActivityLogs: z.boolean().optional(),
  manageSettings: z.boolean().optional(),
});

export const superAdminCreateAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email('Please provide a valid email address.').toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(72)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.'),
  permissions: adminPermissionsSchema.optional(),
  isActive: z.boolean().default(true),
});

export const superAdminUpdateAdminSchema = z
  .object({
    isActive: z.boolean().optional(),
    permissions: adminPermissionsSchema.optional(),
    role: z.enum(['admin', 'super_admin']).optional(),
  })
  .refine(
    (v) =>
      v.isActive !== undefined ||
      v.permissions !== undefined ||
      v.role !== undefined,
    { message: 'Provide isActive, permissions, or role to update.' }
  );

export const adminActivityLogsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  entityType: z.union([z.literal('ALL'), z.enum(ACTIVITY_ENTITY_TYPES)]).optional(),
});

export const updatePortalSettingsSchema = z.object({
  portalName: z.string().trim().min(2).max(80),
  contactEmail: z.string().trim().email('Please provide a valid contact email.'),
  contactPhone: z.string().trim().max(40).default(''),
  officeHours: z.string().trim().min(2).max(120),
  communityNotice: z.string().trim().max(600).default(''),
  allowAnonymousReporting: z.boolean(),
});
