import { z } from 'zod';
import {
  ALLOWED_ATTACHMENT_EXTENSIONS,
  ALLOWED_ATTACHMENT_MIME_TYPES,
  ANNOUNCEMENT_CATEGORIES,
  MAX_ATTACHMENTS_PER_REPORT,
  MAX_FILE_SIZE_BYTES,
  REPORT_PRIORITIES,
  REPORT_STATUSES,
  REPORT_TYPES,
} from './constants';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(120, 'Full name must be 120 characters or fewer.'),
    email: z.string().trim().email('Please enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(72, 'Password must be 72 characters or fewer.')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
      .regex(/[0-9]/, 'Password must contain at least one number.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const profileUpdateSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120, 'Full name must be 120 characters or fewer.'),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required.'),
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(72, 'Password must be 72 characters or fewer.')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
      .regex(/[0-9]/, 'Password must contain at least one number.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
});

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .max(72, 'Password must be 72 characters or fewer.')
      .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
      .regex(/[0-9]/, 'Password must contain at least one number.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const submitReportSchema = z.object({
  departmentId: z.string().regex(objectIdRegex, 'Please select a valid department.'),
  reportType: z.enum(REPORT_TYPES, {
    message: 'Please select a report type.',
  }),
  title: z
    .string()
    .trim()
    .min(4, 'Report title must be at least 4 characters.')
    .max(150, 'Report title must be 150 characters or fewer.'),
  description: z
    .string()
    .trim()
    .min(15, 'Please provide at least 15 characters describing your concern or suggestion.')
    .max(5000, 'Description must be 5000 characters or fewer.'),
  priority: z.enum(REPORT_PRIORITIES, {
    message: 'Please select a priority level.',
  }),
  anonymous: z.boolean(),
});

export const submitSuggestionSchema = z.object({
  departmentId: z.string().regex(objectIdRegex, 'Please select a valid department.'),
  title: z
    .string()
    .trim()
    .min(4, 'Suggestion title must be at least 4 characters.')
    .max(150, 'Suggestion title must be 150 characters or fewer.'),
  description: z
    .string()
    .trim()
    .min(15, 'Please describe your suggestion in at least 15 characters.')
    .max(5000, 'Description must be 5000 characters or fewer.'),
  anonymous: z.boolean(),
});

export const announcementFormSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(160),
  content: z
    .string()
    .trim()
    .min(10, 'Content must be at least 10 characters.')
    .max(4000),
  category: z.enum(ANNOUNCEMENT_CATEGORIES),
  departmentId: z.string().optional(),
  isPublished: z.boolean(),
});

export const createAdminSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required.').max(120),
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(72)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.'),
});

export const adminReportUpdateSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  priority: z.enum(REPORT_PRIORITIES),
  departmentId: z.string().regex(objectIdRegex),
  assignedTo: z.string().regex(objectIdRegex).nullable(),
  adminRemarks: z
    .string()
    .trim()
    .max(3000, 'Admin remarks must be 3000 characters or fewer.')
    .nullable(),
});

export const portalSettingsSchema = z.object({
  portalName: z.string().trim().min(2).max(80),
  contactEmail: z.string().trim().email('Enter a valid contact email.'),
  contactPhone: z.string().trim().max(40),
  officeHours: z.string().trim().min(2).max(120),
  communityNotice: z.string().trim().max(600),
  allowAnonymousReporting: z.boolean(),
});

export interface FileValidationResult {
  valid: File[];
  errors: string[];
}

export function validateAttachments(
  incomingFiles: File[],
  existingCount = 0
): FileValidationResult {
  const valid: File[] = [];
  const errors: string[] = [];

  for (const file of incomingFiles) {
    if (existingCount + valid.length >= MAX_ATTACHMENTS_PER_REPORT) {
      errors.push(`Maximum ${MAX_ATTACHMENTS_PER_REPORT} attachments allowed per report.`);
      break;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const mimeOk = ALLOWED_ATTACHMENT_MIME_TYPES.has(file.type);
    const extOk = ALLOWED_ATTACHMENT_EXTENSIONS.has(ext);

    if (!mimeOk || !extOk) {
      errors.push(
        `"${file.name}" is not a supported format. Only JPG, JPEG, PNG, and PDF files are allowed.`
      );
      continue;
    }

    if (file.size <= 0) {
      errors.push(`"${file.name}" appears to be empty.`);
      continue;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      errors.push(`"${file.name}" exceeds the 5 MB maximum file size.`);
      continue;
    }

    valid.push(file);
  }

  return { valid, errors };
}

export type LoginFormValues = z.infer<typeof loginSchema>;
export type SignUpFormValues = z.infer<typeof signUpSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
export type SubmitReportFormValues = z.infer<typeof submitReportSchema>;
export type SubmitSuggestionFormValues = z.infer<typeof submitSuggestionSchema>;
export type AnnouncementFormValues = z.infer<typeof announcementFormSchema>;
export type CreateAdminFormValues = z.infer<typeof createAdminSchema>;
export type AdminReportUpdateValues = z.infer<typeof adminReportUpdateSchema>;
export type PortalSettingsFormValues = z.infer<typeof portalSettingsSchema>;
