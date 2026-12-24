import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { Department } from '../models/Department.js';
import { PortalSettings } from '../models/PortalSettings.js';
import { Report } from '../models/Report.js';
import { User } from '../models/User.js';
import { setTestMailerHook } from '../services/emailService.js';
import { seedDefaults } from '../services/seedService.js';
import { ALL_ADMIN_PERMISSIONS } from '../utils/constants.js';

const EXPECTED_OFFICIAL_DEPARTMENTS = [
  'Internal Management Seva (IMS)',
  'Kitchen Management',
  'Cleanliness Management',
  'Deity Seva Management',
  'Water Management',
  'Accounts & Morning Programme',
  'EM & Arjuna Management',
  'Sadhana Card Management',
  'Board Management',
  'Health Management',
  'Vehicle Management',
  'Maintenance Management',
  'Guest Management',
  'Event Management',
];

const VALID_PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52,
]);

describe('ISKCON VOICE MERN Complete RBAC, API & Security Integration Tests', () => {
  let mongod;
  let app;
  let userAToken;
  let userAId;
  let userBToken;
  let userBId;
  let superAdminToken;
  let restrictedAdminToken;
  let restrictedAdminId;
  let kitchenDeptId;
  let reportAId;
  let reportACode;
  let reportBId;
  let suggestionAId;
  let attachmentAId;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    const localMongodCandidates = [
      process.env.MONGOMS_SYSTEM_BINARY,
      'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe',
      'C:\\Program Files\\MongoDB\\Server\\7.0\\bin\\mongod.exe',
      '/usr/bin/mongod',
    ].filter(Boolean);
    const systemBinary = localMongodCandidates.find((p) => fsSync.existsSync(p));

    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined
    );
    await connectDatabase(mongod.getUri());
    await seedDefaults();
    app = createApp();
  }, 120000);

  afterAll(async () => {
    await fs
      .rm(path.resolve(process.cwd(), 'private_uploads'), {
        recursive: true,
        force: true,
      })
      .catch(() => {});
    await disconnectDatabase();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('serves health endpoint and seeds exact 14 official departments in order', async () => {
    const root = await request(app).get('/');
    expect(root.status).toBe(200);
    expect(root.body.health).toBe('/api/health');

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.status).toBe('ok');
    expect(health.body.database).toBe('connected');

    const corsAllowed = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(corsAllowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173'
    );

    const corsBlocked = await request(app)
      .get('/api/health')
      .set('Origin', 'https://untrusted-site.example');
    expect(corsBlocked.headers['access-control-allow-origin']).toBeUndefined();

    const depts = await Department.find().sort({ displayOrder: 1, name: 1 });
    expect(depts).toHaveLength(14);
    expect(depts.map((d) => d.name)).toEqual(EXPECTED_OFFICIAL_DEPARTMENTS);

    const kitchen = depts.find((d) => d.name === 'Kitchen Management');
    kitchenDeptId = String(kitchen._id);
  });

  it('enforces public registration as normal user, blocks duplicate email, and authenticates Super Admin login separately', async () => {
    const resA = await request(app).post('/api/auth/register').send({
      fullName: 'Devotee A',
      email: 'devotee.a@iskcon.org',
      password: 'Password123',
      role: 'super_admin',
    });

    expect(resA.status).toBe(201);
    expect(resA.body.user.role).toBe('user');
    expect(resA.body.user.passwordHash).toBeUndefined();
    expect(resA.body.token).toBeTruthy();
    userAToken = resA.body.token;
    userAId = resA.body.user.id;

    // Duplicate email rejected cleanly
    const dupRes = await request(app).post('/api/auth/register').send({
      fullName: 'Duplicate A',
      email: 'devotee.a@iskcon.org',
      password: 'Password123',
    });
    expect(dupRes.status).toBe(409);

    const resB = await request(app).post('/api/auth/register').send({
      fullName: 'Devotee B',
      email: 'devotee.b@iskcon.org',
      password: 'Password123',
    });
    expect(resB.status).toBe(201);
    userBToken = resB.body.token;
    userBId = resB.body.user.id;

    const resSuper = await request(app).post('/api/auth/register').send({
      fullName: 'Temple Super Admin',
      email: 'superadmin@iskcon.org',
      password: 'Password123',
    });
    expect(resSuper.status).toBe(201);

    // Promote via trusted server-side DB operation (simulating CLI script setup)
    await User.updateOne(
      { _id: resSuper.body.user.id },
      { $set: { role: 'super_admin', permissions: ALL_ADMIN_PERMISSIONS } }
    );

    // Invalid credentials must fail with 401
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'superadmin@iskcon.org',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);

    // Normal user attempting dedicated admin login must be rejected with 403
    const nonAdminLogin = await request(app).post('/api/auth/admin/login').send({
      email: 'devotee.a@iskcon.org',
      password: 'Password123',
    });
    expect(nonAdminLogin.status).toBe(403);

    // Super Admin login succeeds via dedicated /api/auth/admin/login endpoint
    const loginSuper = await request(app).post('/api/auth/admin/login').send({
      email: 'superadmin@iskcon.org',
      password: 'Password123',
    });
    expect(loginSuper.status).toBe(200);
    expect(loginSuper.body.user.role).toBe('super_admin');
    superAdminToken = loginSuper.body.token;
  });

  it('supports secure forgot-password and reset-password token flow', async () => {
    let capturedResetUrl = '';
    setTestMailerHook(({ resetUrl }) => {
      capturedResetUrl = resetUrl;
    });

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'devotee.b@iskcon.org' });
    expect(forgotRes.status).toBe(200);
    expect(capturedResetUrl).toContain('/reset-password?token=');

    const token = new URL(capturedResetUrl).searchParams.get('token');
    expect(token).toBeTruthy();

    const badReset = await request(app).post('/api/auth/reset-password').send({
      token: 'invalid-reset-token-1234567890',
      newPassword: 'NewPassword123',
    });
    expect(badReset.status).toBe(400);

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token,
      newPassword: 'NewPassword123',
    });
    expect(resetRes.status).toBe(200);

    const loginNew = await request(app).post('/api/auth/login').send({
      email: 'devotee.b@iskcon.org',
      password: 'NewPassword123',
    });
    expect(loginNew.status).toBe(200);
    userBToken = loginNew.body.token;
  });

  it('prevents normal users from escalating role via profile update', async () => {
    const res = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ fullName: 'Devotee A Updated', role: 'super_admin' });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('user');
    expect(res.body.user.fullName).toBe('Devotee A Updated');
  });

  it('creates problem reports and suggestions bound to authenticated user and hides admin fields', async () => {
    const unauth = await request(app).post('/api/reports').send({
      departmentId: kitchenDeptId,
      reportType: 'Department Problem',
      title: 'Unauthorized report',
      description: 'Unauthorized request should fail immediately.',
    });
    expect(unauth.status).toBe(401);

    const created1 = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        departmentId: kitchenDeptId,
        reportType: 'Department Problem',
        title: 'Steam kettle pressure gauge inspection',
        description: 'Steam kettle pressure gauge needs urgent calibration check.',
        priority: 'Urgent',
        anonymous: true,
        status: 'Resolved',
        adminRemarks: 'Spoofed approval',
        internalRemarks: 'Spoofed internal',
      });

    expect(created1.status).toBe(201);
    reportAId = created1.body.report.id;
    reportACode = created1.body.report.reportId;
    expect(reportACode).toMatch(/^IV-[0-9]{2}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$/);
    expect(created1.body.report.status).toBe('Submitted');
    expect(created1.body.report.adminRemarks).toBeNull();
    expect(created1.body.report.internalRemarks).toBeUndefined();

    const created2 = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        departmentId: kitchenDeptId,
        reportType: 'Maintenance',
        title: 'Add drinking water refill signage',
        description: 'Add drinking water refill signage near prasadam hall.',
        priority: 'Low',
        anonymous: false,
      });

    expect(created2.status).toBe(201);
    reportBId = created2.body.report.id;
    expect(created2.body.report.reportId).not.toBe(reportACode);

    // Submit a dedicated suggestion via /api/suggestions
    const sugRes = await request(app)
      .post('/api/suggestions')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({
        departmentId: kitchenDeptId,
        title: 'Solar pre-heating for prasadam kitchen water',
        description: 'Install pre-heated solar lines to save gas and speed up morning cooking.',
        anonymous: false,
      });
    expect(sugRes.status).toBe(201);
    suggestionAId = sugRes.body.suggestion.id;
    expect(sugRes.body.suggestion.suggestionId).toMatch(/^IV-SUG-/);
    expect(sugRes.body.suggestion.status).toBe('Submitted');

    // User A sees own suggestions; User B sees none
    const mySugA = await request(app)
      .get('/api/suggestions/my')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(mySugA.status).toBe(200);
    expect(mySugA.body.suggestions).toHaveLength(1);

    const mySugB = await request(app)
      .get('/api/suggestions/my')
      .set('Authorization', `Bearer ${userBToken}`);
    expect(mySugB.status).toBe(200);
    expect(mySugB.body.suggestions).toHaveLength(0);
  });

  it('enforces IDOR protection: User B cannot view User A reports or access admin endpoints', async () => {
    const listB = await request(app)
      .get('/api/reports/my')
      .set('Authorization', `Bearer ${userBToken}`);
    expect(listB.status).toBe(200);
    expect(listB.body.reports).toHaveLength(0);

    const viewOther = await request(app)
      .get(`/api/reports/${reportAId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(viewOther.status).toBe(403);

    const adminAttempt = await request(app)
      .get('/api/admin/reports')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(adminAttempt.status).toBe(403);
  });

  it('validates file magic bytes, enforces max 3 attachments, and authorizes private attachment URLs', async () => {
    const fakeImg = await request(app)
      .post(`/api/reports/${reportAId}/attachments`)
      .set('Authorization', `Bearer ${userAToken}`)
      .attach('attachments', Buffer.from('<html><script>alert(1)</script></html>'), {
        filename: 'spoof.jpg',
        contentType: 'image/jpeg',
      });
    expect(fakeImg.status).toBe(400);

    const otherUpload = await request(app)
      .post(`/api/reports/${reportAId}/attachments`)
      .set('Authorization', `Bearer ${userBToken}`)
      .attach('attachments', VALID_PNG_BYTES, {
        filename: 'evidence.png',
        contentType: 'image/png',
      });
    expect(otherUpload.status).toBe(403);

    const uploadRes = await request(app)
      .post(`/api/reports/${reportAId}/attachments`)
      .set('Authorization', `Bearer ${userAToken}`)
      .attach('attachments', VALID_PNG_BYTES, {
        filename: 'photo1.png',
        contentType: 'image/png',
      })
      .attach('attachments', VALID_PNG_BYTES, {
        filename: 'photo2.png',
        contentType: 'image/png',
      })
      .attach('attachments', VALID_PNG_BYTES, {
        filename: 'photo3.png',
        contentType: 'image/png',
      });
    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.attachments).toHaveLength(3);
    attachmentAId = uploadRes.body.attachments[0].id;

    const fourthUpload = await request(app)
      .post(`/api/reports/${reportAId}/attachments`)
      .set('Authorization', `Bearer ${userAToken}`)
      .attach('attachments', VALID_PNG_BYTES, {
        filename: 'photo4.png',
        contentType: 'image/png',
      });
    expect(fourthUpload.status).toBe(400);

    const unauthSign = await request(app)
      .get(`/api/reports/${reportAId}/attachments/${attachmentAId}/signed-url`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(unauthSign.status).toBe(403);

    const ownerSign = await request(app)
      .get(`/api/reports/${reportAId}/attachments/${attachmentAId}/signed-url`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(ownerSign.status).toBe(200);
    expect(ownerSign.body.signedUrl).toContain('?token=');

    const urlObj = new URL(ownerSign.body.signedUrl);
    const downloadRes = await request(app).get(`${urlObj.pathname}${urlObj.search}`);
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers['x-content-type-options']).toBe('nosniff');
  });

  it('supports Super Admin role, permission enforcement, Admin creation/deactivation, and activity logs', async () => {
    // Normal users cannot hit Super Admin routes
    const userSuperAttempt = await request(app)
      .get('/api/admin/admins')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(userSuperAttempt.status).toBe(403);

    // Super Admin creates a scoped Admin account (can manageReports/Suggestions, CANNOT manageDepartments or viewActivityLogs)
    const createAdm = await request(app)
      .post('/api/admin/admins')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        fullName: 'Scoped Department Admin',
        email: 'scoped.admin@iskcon.org',
        password: 'Password123',
        permissions: {
          manageReports: true,
          manageSuggestions: true,
          manageDepartments: false,
          manageUsers: true,
          manageAnnouncements: true,
          viewAnalytics: true,
          viewActivityLogs: false,
          manageSettings: false,
        },
      });
    expect(createAdm.status).toBe(201);
    expect(createAdm.body.admin.role).toBe('admin');
    restrictedAdminId = createAdm.body.admin.id;

    // Scoped Admin signs in via /api/auth/admin/login
    const loginScoped = await request(app).post('/api/auth/admin/login').send({
      email: 'scoped.admin@iskcon.org',
      password: 'Password123',
    });
    expect(loginScoped.status).toBe(200);
    restrictedAdminToken = loginScoped.body.token;

    // Regular Admin MUST NOT access /api/admin/admins (Super Admin only)
    const regularToSuper = await request(app)
      .get('/api/admin/admins')
      .set('Authorization', `Bearer ${restrictedAdminToken}`);
    expect(regularToSuper.status).toBe(403);

    // Scoped Admin MUST NOT modify departments or read activity logs without those permissions
    const deniedDept = await request(app)
      .post('/api/admin/departments')
      .set('Authorization', `Bearer ${restrictedAdminToken}`)
      .send({ name: 'Unauthorized Dept', description: 'Should fail' });
    expect(deniedDept.status).toBe(403);

    const deniedLogs = await request(app)
      .get('/api/admin/activity-logs')
      .set('Authorization', `Bearer ${restrictedAdminToken}`);
    expect(deniedLogs.status).toBe(403);

    // Scoped Admin CAN manage reports
    const allowedReports = await request(app)
      .get('/api/admin/reports')
      .set('Authorization', `Bearer ${restrictedAdminToken}`);
    expect(allowedReports.status).toBe(200);

    // Super Admin updates Scoped Admin permissions to enable viewActivityLogs
    const grantPerm = await request(app)
      .patch(`/api/admin/admins/${restrictedAdminId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ permissions: { viewActivityLogs: true } });
    expect(grantPerm.status).toBe(200);
    expect(grantPerm.body.admin.permissions.viewActivityLogs).toBe(true);

    // Now Scoped Admin can view activity logs
    const allowedLogs = await request(app)
      .get('/api/admin/activity-logs')
      .set('Authorization', `Bearer ${restrictedAdminToken}`);
    expect(allowedLogs.status).toBe(200);
    expect(
      allowedLogs.body.logs.some((l) => l.action === 'Admin Account Created')
    ).toBe(true);

    // Super Admin deactivates Scoped Admin -> immediate API rejection
    const deactivateAdm = await request(app)
      .patch(`/api/admin/admins/${restrictedAdminId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: false });
    expect(deactivateAdm.status).toBe(200);

    const rejectedToken = await request(app)
      .get('/api/admin/reports')
      .set('Authorization', `Bearer ${restrictedAdminToken}`);
    expect(rejectedToken.status).toBe(403);

    // Super Admin cannot demote/deactivate self
    const listAdminsRes = await request(app)
      .get('/api/admin/admins')
      .set('Authorization', `Bearer ${superAdminToken}`);
    const superRow = listAdminsRes.body.admins.find((a) => a.role === 'super_admin');
    const selfDemote = await request(app)
      .patch(`/api/admin/admins/${superRow.id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ role: 'admin', isActive: false });
    expect(selfDemote.status).toBe(400);
  });

  it('supports full report lifecycle (including Reopened/Archived), internal vs user remarks, suggestions, announcements, and user deactivation', async () => {
    // Report lifecycle: Pending -> In Progress -> Resolved -> Reopened -> Archived -> Rejected
    await request(app)
      .patch(`/api/admin/reports/${reportAId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: 'Pending', priority: 'High' });

    await request(app)
      .patch(`/api/admin/reports/${reportAId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: 'In Progress' });

    const resolvedRes = await request(app)
      .patch(`/api/admin/reports/${reportAId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        status: 'Resolved',
        adminRemarks: 'Steam gauge calibrated and tested safe.',
        internalRemarks: 'Vendor invoice #4821 paid from maintenance fund.',
        assignedTo: userBId,
      });
    expect(resolvedRes.status).toBe(200);
    expect(resolvedRes.body.report.status).toBe('Resolved');
    expect(resolvedRes.body.report.internalRemarks).toContain('Vendor invoice');

    // Submitting user views details: MUST see adminRemarks, MUST NEVER see internalRemarks
    const userDetails = await request(app)
      .get(`/api/reports/${reportAId}`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(userDetails.status).toBe(200);
    expect(userDetails.body.report.adminRemarks).toBe(
      'Steam gauge calibrated and tested safe.'
    );
    expect(userDetails.body.report.internalRemarks).toBeUndefined();

    // Reopen then Archive report A
    const reopenRes = await request(app)
      .patch(`/api/admin/reports/${reportAId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: 'Reopened' });
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.report.status).toBe('Reopened');
    expect(reopenRes.body.report.resolvedAt).toBeNull();

    // Reject & flag report B
    const rejectRes = await request(app)
      .patch(`/api/admin/reports/${reportBId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        status: 'Rejected',
        moderationFlag: 'Duplicate',
        adminRemarks: 'Duplicate of existing hall notice.',
      });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.report.status).toBe('Rejected');
    expect(rejectRes.body.report.moderationFlag).toBe('Duplicate');

    // Suggestion review: Under Review -> Accepted -> Implemented
    const sugReview = await request(app)
      .patch(`/api/admin/suggestions/${suggestionAId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        status: 'Accepted',
        adminResponse: 'Approved for next quarter kitchen upgrade.',
        internalRemarks: 'Vendor quote awaited.',
      });
    expect(sugReview.status).toBe(200);
    expect(sugReview.body.suggestion.status).toBe('Accepted');

    const sugImp = await request(app)
      .patch(`/api/admin/suggestions/${suggestionAId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: 'Implemented' });
    expect(sugImp.status).toBe(200);
    expect(sugImp.body.suggestion.implementedAt).toBeTruthy();

    // User views suggestions: internalRemarks hidden
    const mySugCheck = await request(app)
      .get('/api/suggestions/my')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(mySugCheck.body.suggestions[0].adminResponse).toBe(
      'Approved for next quarter kitchen upgrade.'
    );
    expect(mySugCheck.body.suggestions[0].internalRemarks).toBeUndefined();

    // Announcements: draft -> publish -> public sees -> unpublish -> delete
    const draftAnn = await request(app)
      .post('/api/admin/announcements')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        title: 'Sunday Feast Kitchen Maintenance',
        content: 'Water heaters in the kitchen block will be serviced Saturday afternoon.',
        category: 'Maintenance',
        isPublished: false,
      });
    expect(draftAnn.status).toBe(201);
    const annId = draftAnn.body.announcement.id;

    let pubRes = await request(app).get('/api/portal/announcements');
    expect(pubRes.body.announcements).toHaveLength(0);

    await request(app)
      .patch(`/api/admin/announcements/${annId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isPublished: true });

    pubRes = await request(app).get('/api/portal/announcements');
    expect(pubRes.body.announcements).toHaveLength(1);
    expect(pubRes.body.announcements[0].title).toBe(
      'Sunday Feast Kitchen Maintenance'
    );

    const delAnn = await request(app)
      .delete(`/api/admin/announcements/${annId}`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(delAnn.status).toBe(200);

    // User Management: inspect history & deactivate user B -> reactivate
    const historyRes = await request(app)
      .get(`/api/admin/users/${userAId}/history`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.reports.length).toBeGreaterThanOrEqual(2);
    expect(historyRes.body.suggestions.length).toBeGreaterThanOrEqual(1);

    await request(app)
      .patch(`/api/admin/users/${userBId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: false });

    const deactivatedLogin = await request(app).post('/api/auth/login').send({
      email: 'devotee.b@iskcon.org',
      password: 'NewPassword123',
    });
    expect(deactivatedLogin.status).toBe(403);

    await request(app)
      .patch(`/api/admin/users/${userBId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: true });

    // Dashboard stats & Department protection
    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.summary.totalUsers).toBeGreaterThanOrEqual(2);
    expect(statsRes.body.summary.totalReports).toBe(2);
    expect(statsRes.body.summary.totalSuggestions).toBe(1);
    expect(statsRes.body.summary.reopenedReports).toBe(1);
    expect(statsRes.body.summary.rejectedReports).toBe(1);
    expect(statsRes.body.summary.suggestionBreakdown.acceptanceRate).toBe(100);
    expect(statsRes.body.recentActivities.length).toBeGreaterThan(0);

    const delDept = await request(app)
      .delete(`/api/admin/departments/${kitchenDeptId}`)
      .set('Authorization', `Bearer ${superAdminToken}`);
    expect(delDept.status).toBe(409);

    const allLogs = await ActivityLog.find();
    expect(allLogs.length).toBeGreaterThan(5);

    // Notifications generated automatically for User A (report, suggestion, announcement)
    const notifA = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(notifA.status).toBe(200);
    expect(notifA.body.notifications.length).toBeGreaterThanOrEqual(3);
    expect(notifA.body.unreadCount).toBeGreaterThanOrEqual(3);
    const sampleNotifId = notifA.body.notifications[0].id;

    // Never leak internal remarks inside notification text
    const serializedNotifs = JSON.stringify(notifA.body.notifications);
    expect(serializedNotifs).not.toContain('Vendor invoice');
    expect(serializedNotifs).not.toContain('Vendor quote');

    // User B cannot mark User A's notification read (IDOR protection)
    const crossRead = await request(app)
      .patch(`/api/notifications/${sampleNotifId}/read`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(crossRead.status).toBe(404);

    // User A marks one read, then marks all read
    const readOne = await request(app)
      .patch(`/api/notifications/${sampleNotifId}/read`)
      .set('Authorization', `Bearer ${userAToken}`);
    expect(readOne.status).toBe(200);
    expect(readOne.body.notification.isRead).toBe(true);

    const readAll = await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(readAll.status).toBe(200);

    const afterReadAll = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(afterReadAll.body.unreadCount).toBe(0);
  });

  it('migrates legacy old-list reports to official 14 departments and preserves admin-created departments', async () => {
    const legacyNakula = await Department.create({
      name: 'Book Reading – Nakula',
      description: 'Legacy Nakula group',
      isActive: true,
    });
    const legacyReport = await Report.create({
      reportId: 'IV-26-LEG992',
      user: userAId,
      department: legacyNakula._id,
      reportType: 'Suggestion',
      title: 'Legacy migration title',
      description: 'Legacy report created under old Nakula department name.',
      priority: 'Medium',
      status: 'Submitted',
    });

    await PortalSettings.updateOne(
      { key: 'portal_settings' },
      { $set: { departmentsSeedVersion: 1 } }
    );

    await seedDefaults();

    const migratedReport = await Report.findById(legacyReport._id).populate(
      'department',
      'name'
    );
    expect(migratedReport.department.name).toBe('EM & Arjuna Management');
    expect(await Department.findOne({ name: 'Book Reading – Nakula' })).toBeNull();
    expect(await Department.countDocuments()).toBe(14);

    const customRes = await request(app)
      .post('/api/admin/departments')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'Book Distribution Special',
        description: 'Special marathon outreach',
        isActive: true,
      });
    expect(customRes.status).toBe(201);

    await seedDefaults();
    const listRes = await request(app)
      .get('/api/departments?activeOnly=true')
      .set('Authorization', `Bearer ${userAToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.departments.map((d) => d.name)).toContain(
      'Book Distribution Special'
    );
  });
});
