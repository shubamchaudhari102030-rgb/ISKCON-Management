import { describe, expect, it } from 'vitest';
import { normalizeApiBaseUrl } from '@/lib/apiClient';
import { formatAppError } from '@/utils/errors';
import { sanitizeCsvCell, sanitizeFileName } from '@/utils/format';
import {
  announcementFormSchema,
  createAdminSchema,
  loginSchema,
  signUpSchema,
  submitReportSchema,
  submitSuggestionSchema,
  validateAttachments,
} from '@/utils/validation';

describe('Frontend Validation Schemas & Security Helpers', () => {
  it('validates signUpSchema and never includes a role field', () => {
    const valid = signUpSchema.safeParse({
      fullName: 'Radha Dasa',
      email: 'radha@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(valid.success).toBe(true);
    expect('role' in signUpSchema.shape).toBe(false);

    const weak = signUpSchema.safeParse({
      fullName: 'Radha Dasa',
      email: 'radha@example.com',
      password: 'short',
      confirmPassword: 'short',
    });
    expect(weak.success).toBe(false);
  });

  it('validates loginSchema strictly', () => {
    expect(
      loginSchema.safeParse({ email: 'bad-email', password: '' }).success
    ).toBe(false);
    expect(
      loginSchema.safeParse({ email: 'user@iskcon.org', password: 'Password123' })
        .success
    ).toBe(true);
  });

  it('validates submitReportSchema with Low/Medium/High/Urgent priority and title bounds', () => {
    const res = submitReportSchema.safeParse({
      departmentId: '507f1f77bcf86cd799439011',
      reportType: 'Department Problem',
      title: 'Leaking water cooler on 2nd floor',
      description: 'Water cooler on the second floor is leaking continuously.',
      priority: 'High',
      anonymous: true,
    });
    expect(res.success).toBe(true);

    const invalidDept = submitReportSchema.safeParse({
      departmentId: 'not-an-object-id',
      reportType: 'Maintenance',
      title: 'Recycling signage',
      description: 'Install clearer recycling bins outside prasadam hall.',
      priority: 'Medium',
      anonymous: false,
    });
    expect(invalidDept.success).toBe(false);

    const shortTitle = submitReportSchema.safeParse({
      departmentId: '507f1f77bcf86cd799439011',
      reportType: 'Maintenance',
      title: 'Hi',
      description: 'Install clearer recycling bins outside prasadam hall.',
      priority: 'Low',
      anonymous: false,
    });
    expect(shortTitle.success).toBe(false);
  });

  it('validates submitSuggestionSchema, announcementFormSchema, and createAdminSchema', () => {
    expect(
      submitSuggestionSchema.safeParse({
        departmentId: '507f1f77bcf86cd799439011',
        title: 'Cleanliness schedule notice board',
        description: 'Display daily seva assignments clearly near ashram entrance.',
        anonymous: false,
      }).success
    ).toBe(true);

    expect(
      announcementFormSchema.safeParse({
        title: 'Sunday Feast Maintenance',
        content: 'Water supply maintenance between 2 PM and 4 PM.',
        category: 'Maintenance',
        isPublished: true,
      }).success
    ).toBe(true);

    expect(
      createAdminSchema.safeParse({
        fullName: 'Dept Lead',
        email: 'lead@iskcon.org',
        password: 'Password123',
      }).success
    ).toBe(true);
  });

  it('enforces allowed file types, 5 MB limit, and max 3 attachments', () => {
    const validImg = new File([new Uint8Array(1024)], 'photo.jpg', {
      type: 'image/jpeg',
    });
    const validPdf = new File([new Uint8Array(2048)], 'receipt.pdf', {
      type: 'application/pdf',
    });
    const badExec = new File([new Uint8Array(512)], 'script.exe', {
      type: 'application/x-msdownload',
    });
    const tooLarge = new File([new Uint8Array(5 * 1024 * 1024 + 10)], 'huge.png', {
      type: 'image/png',
    });

    const result = validateAttachments([validImg, badExec, tooLarge, validPdf], 0);
    expect(result.valid).toHaveLength(2);
    expect(result.errors).toHaveLength(2);

    const overLimit = validateAttachments([validImg, validPdf], 2);
    expect(overLimit.valid).toHaveLength(1);
    expect(overLimit.errors[0]).toContain('Maximum 3 attachments');
  });

  it('neutralizes CSV spreadsheet formula injection payloads', () => {
    expect(sanitizeCsvCell('=HYPERLINK("http://evil")')).toBe(
      `"'=HYPERLINK(""http://evil"")"`
    );
    expect(sanitizeCsvCell('+SUM(A1:A2)')).toBe(`"'+SUM(A1:A2)"`);
    expect(sanitizeCsvCell('Normal text')).toBe(`"Normal text"`);
  });

  it('sanitizes filenames and formats errors safely', () => {
    expect(sanitizeFileName('../../etc/passwd.jpg')).toBe('.._.._etc_passwd.jpg');
    expect(formatAppError(new Error('Invalid credentials'))).toBe(
      'Invalid credentials'
    );
  });

  it('normalizes API base URLs with trailing slashes or missing /api', () => {
    expect(normalizeApiBaseUrl('https://iskcon-api.onrender.com')).toBe(
      'https://iskcon-api.onrender.com/api'
    );
    expect(normalizeApiBaseUrl('https://iskcon-api.onrender.com/')).toBe(
      'https://iskcon-api.onrender.com/api'
    );
    expect(normalizeApiBaseUrl('https://iskcon-api.onrender.com/api/')).toBe(
      'https://iskcon-api.onrender.com/api'
    );
    expect(normalizeApiBaseUrl('  http://localhost:5000/api///  ')).toBe(
      'http://localhost:5000/api'
    );
  });
});
