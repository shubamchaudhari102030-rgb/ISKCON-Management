import { User } from '../models/User.js';
import {
  createAdminAccount,
  createDepartment,
  deleteDepartmentIfUnused,
  getAdminDashboardStats,
  getDepartmentReportsAdmin,
  getUserSubmissionHistoryAdmin,
  listAdminAccounts,
  listAllReports,
  listDepartmentsWithCounts,
  listRecentActivityLogs,
  listUsersWithCounts,
  manageUser,
  updateAdminAccount,
  updateDepartment,
  updatePortalSettings,
  updateReportWithAudit,
} from '../services/adminService.js';
import {
  createAnnouncement,
  deleteAnnouncement,
  listAllAnnouncementsAdmin,
  updateAnnouncement,
} from '../services/announcementService.js';
import {
  listAllSuggestions,
  updateSuggestionWithAudit,
} from '../services/suggestionService.js';

export async function getDashboardStats(_req, res) {
  const stats = await getAdminDashboardStats();
  res.status(200).json(stats);
}

export async function getDirectoryMembers(_req, res) {
  const members = await User.find({ isActive: true })
    .select('fullName role isActive')
    .sort({ fullName: 1 })
    .limit(200);
  res.status(200).json({
    members: members.map((m) => ({
      id: String(m._id),
      fullName: m.fullName,
      role: m.role,
    })),
  });
}

export async function getAllReports(req, res) {
  const result = await listAllReports(req.validatedQuery);
  res.status(200).json(result);
}

export async function updateReport(req, res) {
  const report = await updateReportWithAudit(
    req.params.id,
    req.user,
    req.validatedBody
  );
  res.status(200).json({ report });
}

export async function getAllSuggestions(req, res) {
  const result = await listAllSuggestions(req.validatedQuery);
  res.status(200).json(result);
}

export async function updateSuggestion(req, res) {
  const suggestion = await updateSuggestionWithAudit(
    req.params.id,
    req.user,
    req.validatedBody
  );
  res.status(200).json({ suggestion });
}

export async function getDepartmentsWithCounts(_req, res) {
  const departments = await listDepartmentsWithCounts();
  res.status(200).json({ departments });
}

export async function getDepartmentReports(req, res) {
  const result = await getDepartmentReportsAdmin(req.params.id);
  res.status(200).json(result);
}

export async function addDepartment(req, res) {
  const department = await createDepartment(req.user, req.validatedBody);
  res.status(201).json({ department });
}

export async function editDepartment(req, res) {
  const department = await updateDepartment(
    req.user,
    req.params.id,
    req.validatedBody
  );
  res.status(200).json({ department });
}

export async function removeDepartment(req, res) {
  await deleteDepartmentIfUnused(req.user, req.params.id);
  res.status(200).json({ message: 'Unused department removed.' });
}

export async function getUsers(_req, res) {
  const users = await listUsersWithCounts();
  res.status(200).json({ users });
}

export async function getUserHistory(req, res) {
  const history = await getUserSubmissionHistoryAdmin(req.params.id);
  res.status(200).json(history);
}

export async function updateUserAccess(req, res) {
  const user = await manageUser(req.params.id, req.user, req.validatedBody);
  res.status(200).json({ user });
}

export async function getAnnouncements(_req, res) {
  const announcements = await listAllAnnouncementsAdmin();
  res.status(200).json({ announcements });
}

export async function addAnnouncement(req, res) {
  const announcement = await createAnnouncement(req.user, req.validatedBody);
  res.status(201).json({ announcement });
}

export async function editAnnouncement(req, res) {
  const announcement = await updateAnnouncement(
    req.params.id,
    req.user,
    req.validatedBody
  );
  res.status(200).json({ announcement });
}

export async function removeAnnouncement(req, res) {
  await deleteAnnouncement(req.params.id, req.user);
  res.status(200).json({ message: 'Announcement deleted.' });
}

export async function getAdmins(_req, res) {
  const admins = await listAdminAccounts();
  res.status(200).json({ admins });
}

export async function addAdminAccount(req, res) {
  const admin = await createAdminAccount(req.user, req.validatedBody);
  res.status(201).json({ admin });
}

export async function editAdminAccount(req, res) {
  const admin = await updateAdminAccount(
    req.params.id,
    req.user,
    req.validatedBody
  );
  res.status(200).json({ admin });
}

export async function getActivityLogs(req, res) {
  const logs = await listRecentActivityLogs(req.validatedQuery);
  res.status(200).json({ logs });
}

export async function savePortalSettings(req, res) {
  const settings = await updatePortalSettings(req.user._id, req.validatedBody);
  res.status(200).json({ settings });
}
