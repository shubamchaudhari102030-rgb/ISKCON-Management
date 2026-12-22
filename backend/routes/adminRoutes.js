import { Router } from 'express';
import {
  addAdminAccount,
  addAnnouncement,
  addDepartment,
  editAdminAccount,
  editAnnouncement,
  editDepartment,
  getActivityLogs,
  getAdmins,
  getAllReports,
  getAllSuggestions,
  getAnnouncements,
  getDashboardStats,
  getDepartmentReports,
  getDepartmentsWithCounts,
  getDirectoryMembers,
  getUserHistory,
  getUsers,
  removeAnnouncement,
  removeDepartment,
  savePortalSettings,
  updateReport,
  updateSuggestion,
  updateUserAccess,
} from '../controllers/adminController.js';
import {
  requireAdmin,
  requireAuth,
  requirePermission,
  requireSuperAdmin,
} from '../middleware/authMiddleware.js';
import {
  validateBody,
  validateObjectIdParam,
  validateQuery,
} from '../middleware/validateMiddleware.js';
import {
  adminActivityLogsQuerySchema,
  adminManageUserSchema,
  adminReportsQuerySchema,
  adminSuggestionsQuerySchema,
  adminUpdateReportSchema,
  adminUpdateSuggestionSchema,
  createAnnouncementSchema,
  createDepartmentSchema,
  superAdminCreateAdminSchema,
  superAdminUpdateAdminSchema,
  updateAnnouncementSchema,
  updateDepartmentSchema,
  updatePortalSettingsSchema,
} from '../utils/validators.js';

const router = Router();

// Server-side authorization guard enforced on every admin endpoint
router.use(requireAuth, requireAdmin);

router.get('/stats', getDashboardStats);
router.get('/directory', getDirectoryMembers);

// Reports
router.get(
  '/reports',
  requirePermission('manageReports'),
  validateQuery(adminReportsQuerySchema),
  getAllReports
);
router.patch(
  '/reports/:id',
  requirePermission('manageReports'),
  validateObjectIdParam('id'),
  validateBody(adminUpdateReportSchema),
  updateReport
);

// Suggestions
router.get(
  '/suggestions',
  requirePermission('manageSuggestions'),
  validateQuery(adminSuggestionsQuerySchema),
  getAllSuggestions
);
router.patch(
  '/suggestions/:id',
  requirePermission('manageSuggestions'),
  validateObjectIdParam('id'),
  validateBody(adminUpdateSuggestionSchema),
  updateSuggestion
);

// Departments
router.get('/departments', getDepartmentsWithCounts);
router.get(
  '/departments/:id/reports',
  requirePermission('manageDepartments'),
  validateObjectIdParam('id'),
  getDepartmentReports
);
router.post(
  '/departments',
  requirePermission('manageDepartments'),
  validateBody(createDepartmentSchema),
  addDepartment
);
router.patch(
  '/departments/:id',
  requirePermission('manageDepartments'),
  validateObjectIdParam('id'),
  validateBody(updateDepartmentSchema),
  editDepartment
);
router.delete(
  '/departments/:id',
  requirePermission('manageDepartments'),
  validateObjectIdParam('id'),
  removeDepartment
);

// Community Users
router.get('/users', requirePermission('manageUsers'), getUsers);
router.get(
  '/users/:id/history',
  requirePermission('manageUsers'),
  validateObjectIdParam('id'),
  getUserHistory
);
router.patch(
  '/users/:id',
  requirePermission('manageUsers'),
  validateObjectIdParam('id'),
  validateBody(adminManageUserSchema),
  updateUserAccess
);

// Announcements
router.get(
  '/announcements',
  requirePermission('manageAnnouncements'),
  getAnnouncements
);
router.post(
  '/announcements',
  requirePermission('manageAnnouncements'),
  validateBody(createAnnouncementSchema),
  addAnnouncement
);
router.patch(
  '/announcements/:id',
  requirePermission('manageAnnouncements'),
  validateObjectIdParam('id'),
  validateBody(updateAnnouncementSchema),
  editAnnouncement
);
router.delete(
  '/announcements/:id',
  requirePermission('manageAnnouncements'),
  validateObjectIdParam('id'),
  removeAnnouncement
);

// Activity Logs
router.get(
  '/activity-logs',
  requirePermission('viewActivityLogs'),
  validateQuery(adminActivityLogsQuerySchema),
  getActivityLogs
);

// Portal Settings
router.put(
  '/settings',
  requirePermission('manageSettings'),
  validateBody(updatePortalSettingsSchema),
  savePortalSettings
);

// Super Admin Exclusive Management
router.get('/admins', requireSuperAdmin, getAdmins);
router.post(
  '/admins',
  requireSuperAdmin,
  validateBody(superAdminCreateAdminSchema),
  addAdminAccount
);
router.patch(
  '/admins/:id',
  requireSuperAdmin,
  validateObjectIdParam('id'),
  validateBody(superAdminUpdateAdminSchema),
  editAdminAccount
);

export default router;
