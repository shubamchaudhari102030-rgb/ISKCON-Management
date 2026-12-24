import bcrypt from 'bcryptjs';
import { Department } from '../models/Department.js';
import { PortalSettings } from '../models/PortalSettings.js';
import { Report } from '../models/Report.js';
import { ReportAttachment } from '../models/ReportAttachment.js';
import { Suggestion } from '../models/Suggestion.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import {
  ALL_ADMIN_PERMISSIONS,
  DEFAULT_ADMIN_PERMISSIONS,
  REPORT_PRIORITIES,
} from '../utils/constants.js';
import {
  queryActivityLogs,
  recordActivityLog,
  recordActivityLogs,
} from './activityLogService.js';
import { createUserNotification } from './notificationService.js';

function getIsoWeekKey(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export async function getAdminDashboardStats() {
  const now = new Date();
  const twelveMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));

  const [
    totalUsers,
    activeUsers,
    statusAgg,
    avgResolutionAgg,
    urgentAgg,
    deptAgg,
    allDepts,
    recentReportsForTrends,
    priorityAgg,
    suggestionAgg,
    suggestionDeptAgg,
    attentionReportsRaw,
    recentActivities,
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    User.countDocuments({ role: 'user', isActive: true }),
    Report.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Report.aggregate([
      { $match: { resolvedAt: { $ne: null } } },
      {
        $group: {
          _id: null,
          avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } },
        },
      },
    ]),
    Report.aggregate([
      { $match: { isArchived: false, priority: 'Urgent' } },
      {
        $group: {
          _id: null,
          totalUrgent: { $sum: 1 },
          activeUrgent: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Rejected', 'Archived']] }, 0, 1],
            },
          },
        },
      },
    ]),
    Report.aggregate([
      { $match: { isArchived: false } },
      {
        $group: {
          _id: '$department',
          totalCount: { $sum: 1 },
          openCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Rejected', 'Archived']] }, 0, 1],
            },
          },
          resolvedCount: {
            $sum: {
              $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0],
            },
          },
          urgentCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$priority', 'Urgent'] },
                    { $not: [{ $in: ['$status', ['Resolved', 'Rejected', 'Archived']] }] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          avgMs: {
            $avg: {
              $cond: [
                { $ne: ['$resolvedAt', null] },
                { $subtract: ['$resolvedAt', '$createdAt'] },
                null,
              ],
            },
          },
        },
      },
    ]),
    Department.find().populate('inCharge', 'fullName email').sort({ displayOrder: 1, name: 1 }),
    Report.find({
      $or: [
        { createdAt: { $gte: twelveMonthsAgo } },
        { resolvedAt: { $gte: twelveMonthsAgo } },
      ],
    }).select('createdAt resolvedAt'),
    Report.aggregate([
      { $match: { isArchived: false } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Suggestion.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Suggestion.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
    ]),
    Report.find({
      isArchived: false,
      status: { $in: ['Submitted', 'Pending', 'Reopened'] },
    })
      .populate('department', 'name')
      .populate('user', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(20),
    queryActivityLogs({ limit: 12 }),
  ]);

  const statusMap = new Map(statusAgg.map((s) => [s._id, s.count]));
  const submittedReports = statusMap.get('Submitted') || 0;
  const pendingReports = statusMap.get('Pending') || 0;
  const inProgressReports = statusMap.get('In Progress') || 0;
  const resolvedReports = statusMap.get('Resolved') || 0;
  const rejectedReports = statusMap.get('Rejected') || 0;
  const reopenedReports = statusMap.get('Reopened') || 0;
  const archivedReports = statusMap.get('Archived') || 0;
  const totalReports =
    submittedReports +
    pendingReports +
    inProgressReports +
    resolvedReports +
    rejectedReports +
    reopenedReports;

  const avgHours = avgResolutionAgg[0]?.avgMs
    ? Number((avgResolutionAgg[0].avgMs / 3600000).toFixed(1))
    : 0;

  const sugStatusMap = new Map(suggestionAgg.map((s) => [s._id, s.count]));
  const sugSubmitted = sugStatusMap.get('Submitted') || 0;
  const sugUnderReview = sugStatusMap.get('Under Review') || 0;
  const sugAccepted = sugStatusMap.get('Accepted') || 0;
  const sugRejected = sugStatusMap.get('Rejected') || 0;
  const sugImplemented = sugStatusMap.get('Implemented') || 0;
  const totalSuggestions =
    sugSubmitted + sugUnderReview + sugAccepted + sugRejected + sugImplemented;
  const suggestionAcceptanceRate =
    totalSuggestions > 0
      ? Math.round(((sugAccepted + sugImplemented) / totalSuggestions) * 100)
      : 0;

  const deptStatsMap = new Map(deptAgg.map((d) => [String(d._id), d]));
  const sugDeptMap = new Map(suggestionDeptAgg.map((d) => [String(d._id), d.count]));

  const byDepartment = allDepts
    .map((d) => {
      const counts = deptStatsMap.get(String(d._id));
      const totalCount = counts?.totalCount || 0;
      const resolvedCount = counts?.resolvedCount || 0;
      const resolutionRate =
        totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;
      const avgResolutionHours = counts?.avgMs
        ? Number((counts.avgMs / 3600000).toFixed(1))
        : 0;
      return {
        id: String(d._id),
        name: d.name,
        isActive: d.isActive,
        inChargeName: d.inCharge?.fullName || null,
        totalCount,
        openCount: counts?.openCount || 0,
        resolvedCount,
        urgentCount: counts?.urgentCount || 0,
        resolutionRate,
        avgResolutionHours,
        totalSuggestions: sugDeptMap.get(String(d._id)) || 0,
      };
    })
    .sort((a, b) => b.totalCount - a.totalCount || a.name.localeCompare(b.name));

  // Build Daily (30d), Weekly (12w), and Monthly (12m) trends
  const dailySubmitted = new Map();
  const dailyResolved = new Map();
  const weeklySubmitted = new Map();
  const weeklyResolved = new Map();
  const monthlySubmitted = new Map();
  const monthlyResolved = new Map();

  for (const r of recentReportsForTrends) {
    if (r.createdAt) {
      const isoDay = r.createdAt.toISOString().slice(0, 10);
      dailySubmitted.set(isoDay, (dailySubmitted.get(isoDay) || 0) + 1);

      const wk = getIsoWeekKey(r.createdAt);
      weeklySubmitted.set(wk, (weeklySubmitted.get(wk) || 0) + 1);

      const mo = r.createdAt.toISOString().slice(0, 7);
      monthlySubmitted.set(mo, (monthlySubmitted.get(mo) || 0) + 1);
    }
    if (r.resolvedAt) {
      const isoDay = r.resolvedAt.toISOString().slice(0, 10);
      dailyResolved.set(isoDay, (dailyResolved.get(isoDay) || 0) + 1);

      const wk = getIsoWeekKey(r.resolvedAt);
      weeklyResolved.set(wk, (weeklyResolved.get(wk) || 0) + 1);

      const mo = r.resolvedAt.toISOString().slice(0, 7);
      monthlyResolved.set(mo, (monthlyResolved.get(mo) || 0) + 1);
    }
  }

  const trend30d = [];
  for (let offset = 29; offset >= 0; offset--) {
    const dt = new Date(Date.now() - offset * 86400 * 1000);
    const isoDay = dt.toISOString().slice(0, 10);
    const label = dt.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      timeZone: 'UTC',
    });
    trend30d.push({
      date: isoDay,
      label,
      submitted: dailySubmitted.get(isoDay) || 0,
      resolved: dailyResolved.get(isoDay) || 0,
    });
  }

  const weeklyTrend = [];
  for (let offset = 11; offset >= 0; offset--) {
    const dt = new Date(Date.now() - offset * 7 * 86400 * 1000);
    const wk = getIsoWeekKey(dt);
    weeklyTrend.push({
      date: wk,
      label: wk,
      submitted: weeklySubmitted.get(wk) || 0,
      resolved: weeklyResolved.get(wk) || 0,
    });
  }

  const monthlyTrend = [];
  for (let offset = 11; offset >= 0; offset--) {
    const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const mo = dt.toISOString().slice(0, 7);
    const label = dt.toLocaleDateString('en-US', {
      month: 'short',
      year: '2-digit',
      timeZone: 'UTC',
    });
    monthlyTrend.push({
      date: mo,
      label,
      submitted: monthlySubmitted.get(mo) || 0,
      resolved: monthlyResolved.get(mo) || 0,
    });
  }

  const prioMap = new Map(priorityAgg.map((p) => [p._id, p.count]));
  const byPriority = REPORT_PRIORITIES.map((priority) => ({
    priority,
    count: prioMap.get(priority) || 0,
  }));

  const priorityRank = { Urgent: 0, High: 1, Medium: 2, Low: 3 };
  const attentionReports = [...attentionReportsRaw]
    .sort((a, b) => {
      const pDiff = (priorityRank[a.priority] ?? 2) - (priorityRank[b.priority] ?? 2);
      if (pDiff !== 0) return pDiff;
      return new Date(b.createdAt) - new Date(a.createdAt);
    })
    .slice(0, 8)
    .map((r) => r.toJSON());

  return {
    summary: {
      totalUsers,
      activeUsers,
      totalReports,
      submittedReports,
      pendingReports,
      inProgressReports,
      resolvedReports,
      rejectedReports,
      reopenedReports,
      archivedReports,
      urgentReports: urgentAgg[0]?.activeUrgent || 0,
      totalUrgent: urgentAgg[0]?.totalUrgent || 0,
      avgResolutionHours: avgHours,
      totalSuggestions,
      suggestionBreakdown: {
        submitted: sugSubmitted,
        underReview: sugUnderReview,
        accepted: sugAccepted,
        rejected: sugRejected,
        implemented: sugImplemented,
        acceptanceRate: suggestionAcceptanceRate,
      },
    },
    byDepartment,
    trend30d,
    weeklyTrend,
    monthlyTrend,
    byPriority,
    attentionReports,
    recentActivities,
  };
}

export async function listAllReports(query) {
  const filter = {};

  if (query.status === 'Archived') {
    filter.$or = [{ status: 'Archived' }, { isArchived: true }];
  } else if (query.showArchived) {
    filter.isArchived = true;
  } else {
    filter.isArchived = false;
  }

  if (query.departmentId && query.departmentId !== 'ALL') {
    filter.department = query.departmentId;
  }
  if (query.status && query.status !== 'ALL' && query.status !== 'Archived') {
    filter.status = query.status;
  }
  if (query.priority && query.priority !== 'ALL') {
    filter.priority = query.priority;
  }
  if (query.reportType && query.reportType !== 'ALL') {
    filter.reportType = query.reportType;
  }

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) {
      filter.createdAt.$gte = new Date(`${query.startDate}T00:00:00.000Z`);
    }
    if (query.endDate) {
      filter.createdAt.$lte = new Date(`${query.endDate}T23:59:59.999Z`);
    }
  }

  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const matchedUsers = await User.find({
      $or: [{ fullName: regex }, { email: regex }],
    })
      .select('_id')
      .limit(50);
    const matchedUserIds = matchedUsers.map((u) => u._id);

    const searchClauses = [
      { reportId: regex },
      { title: regex },
      { description: regex },
      ...(matchedUserIds.length > 0 ? [{ user: { $in: matchedUserIds } }] : []),
    ];

    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClauses }];
      delete filter.$or;
    } else {
      filter.$or = searchClauses;
    }
  }

  const skip = (query.page - 1) * query.pageSize;

  const [rows, totalCount] = await Promise.all([
    Report.find(filter)
      .populate('department', 'name isActive')
      .populate('user', 'fullName email')
      .populate('assignedTo', 'fullName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.pageSize),
    Report.countDocuments(filter),
  ]);

  const reportIds = rows.map((r) => r._id);
  const attachments = await ReportAttachment.find({
    report: { $in: reportIds },
  }).sort({ createdAt: 1 });

  const attMap = new Map();
  for (const att of attachments) {
    const key = String(att.report);
    const list = attMap.get(key) || [];
    list.push(att.toJSON());
    attMap.set(key, list);
  }

  const reports = rows.map((r) => {
    const json = r.toJSON();
    json.attachments = attMap.get(String(r._id)) || [];
    return json;
  });

  return { reports, totalCount };
}

export async function updateReportWithAudit(reportObjectId, adminUser, updates) {
  const report = await Report.findById(reportObjectId);
  if (!report) {
    throw new ApiError(404, 'Report not found.');
  }

  const auditEntries = [];
  const remarkNote = updates.actionNote?.trim() || null;

  if (updates.status !== undefined && updates.status !== report.status) {
    auditEntries.push({
      entityType: 'report',
      entityId: report._id,
      entityLabel: report.reportId,
      performedBy: adminUser._id,
      action:
        updates.status === 'Reopened' ? 'Report Reopened' : 'Status Changed',
      oldValue: report.status,
      newValue: updates.status,
      remarks: remarkNote,
    });

    if (updates.status === 'Resolved') {
      if (!report.resolvedAt) report.resolvedAt = new Date();
      report.isArchived = false;
      report.archivedAt = null;
    } else if (updates.status === 'Archived') {
      report.isArchived = true;
      if (!report.archivedAt) report.archivedAt = new Date();
    } else if (updates.status === 'Reopened') {
      report.resolvedAt = null;
      report.isArchived = false;
      report.archivedAt = null;
    } else {
      if (report.status === 'Resolved') {
        report.resolvedAt = null;
      }
      if (report.status === 'Archived') {
        report.isArchived = false;
        report.archivedAt = null;
      }
    }

    report.status = updates.status;
  }

  if (updates.priority !== undefined && updates.priority !== report.priority) {
    auditEntries.push({
      entityType: 'report',
      entityId: report._id,
      entityLabel: report.reportId,
      performedBy: adminUser._id,
      action: 'Priority Changed',
      oldValue: report.priority,
      newValue: updates.priority,
    });
    report.priority = updates.priority;
  }

  if (
    updates.moderationFlag !== undefined &&
    updates.moderationFlag !== report.moderationFlag
  ) {
    auditEntries.push({
      entityType: 'report',
      entityId: report._id,
      entityLabel: report.reportId,
      performedBy: adminUser._id,
      action: 'Moderation Flag Updated',
      oldValue: report.moderationFlag,
      newValue: updates.moderationFlag,
    });
    report.moderationFlag = updates.moderationFlag;
  }

  if (
    updates.departmentId !== undefined &&
    String(updates.departmentId) !== String(report.department)
  ) {
    const [oldDept, newDept] = await Promise.all([
      Department.findById(report.department),
      Department.findById(updates.departmentId),
    ]);
    if (!newDept) {
      throw new ApiError(400, 'Target department does not exist.');
    }
    auditEntries.push({
      entityType: 'report',
      entityId: report._id,
      entityLabel: report.reportId,
      performedBy: adminUser._id,
      action: 'Department Reassigned',
      oldValue: oldDept?.name || null,
      newValue: newDept.name,
    });
    report.department = newDept._id;
  }

  if (updates.assignedTo !== undefined) {
    const prevId = report.assignedTo ? String(report.assignedTo) : null;
    const nextId = updates.assignedTo ? String(updates.assignedTo) : null;
    if (prevId !== nextId) {
      const [prevUser, nextUser] = await Promise.all([
        prevId ? User.findById(prevId) : null,
        nextId ? User.findById(nextId) : null,
      ]);
      if (nextId && !nextUser) {
        throw new ApiError(400, 'Assigned user does not exist.');
      }
      auditEntries.push({
        entityType: 'report',
        entityId: report._id,
        entityLabel: report.reportId,
        performedBy: adminUser._id,
        action: 'Assignee Updated',
        oldValue: prevUser?.fullName || 'Unassigned',
        newValue: nextUser?.fullName || 'Unassigned',
      });
      report.assignedTo = nextUser ? nextUser._id : null;
    }
  }

  if (updates.adminRemarks !== undefined) {
    const normalizedNew = updates.adminRemarks?.trim() || null;
    const normalizedOld = report.adminRemarks?.trim() || null;
    if (normalizedNew !== normalizedOld) {
      auditEntries.push({
        entityType: 'report',
        entityId: report._id,
        entityLabel: report.reportId,
        performedBy: adminUser._id,
        action: 'User-Visible Response Updated',
        oldValue: normalizedOld ? normalizedOld.slice(0, 200) : null,
        newValue: normalizedNew ? normalizedNew.slice(0, 200) : 'Cleared',
      });
      report.adminRemarks = normalizedNew;
    }
  }

  if (updates.internalRemarks !== undefined) {
    const normalizedNew = updates.internalRemarks?.trim() || null;
    const normalizedOld = report.internalRemarks?.trim() || null;
    if (normalizedNew !== normalizedOld) {
      auditEntries.push({
        entityType: 'report',
        entityId: report._id,
        entityLabel: report.reportId,
        performedBy: adminUser._id,
        action: 'Internal Remarks Updated',
        oldValue: normalizedOld ? normalizedOld.slice(0, 200) : null,
        newValue: normalizedNew ? normalizedNew.slice(0, 200) : 'Cleared',
      });
      report.internalRemarks = normalizedNew;
    }
  }

  if (
    updates.isArchived !== undefined &&
    Boolean(updates.isArchived) !== report.isArchived
  ) {
    const nextArchived = Boolean(updates.isArchived);
    const oldStatus = report.status;
    report.isArchived = nextArchived;
    report.archivedAt = nextArchived ? new Date() : null;
    if (nextArchived) {
      report.status = 'Archived';
    } else if (report.status === 'Archived') {
      report.status = 'Reopened';
      report.resolvedAt = null;
    }
    auditEntries.push({
      entityType: 'report',
      entityId: report._id,
      entityLabel: report.reportId,
      performedBy: adminUser._id,
      action: nextArchived ? 'Report Archived' : 'Report Restored',
      oldValue: oldStatus,
      newValue: report.status,
    });
  }

  await report.save();
  await recordActivityLogs(auditEntries);

  const statusChangedEntry = auditEntries.find(
    (e) => e.action === 'Status Changed' || e.action === 'Report Reopened' || e.action === 'Report Archived' || e.action === 'Report Restored'
  );
  const remarksChangedEntry = auditEntries.find(
    (e) => e.action === 'User-Visible Response Updated'
  );

  if (statusChangedEntry) {
    await createUserNotification({
      userId: report.user,
      type: 'report_status',
      title: `Report ${report.reportId} updated to ${report.status}`,
      message: `Your report "${report.title}" status changed from ${statusChangedEntry.oldValue || 'previous status'} to ${report.status}.`,
      link: `/reports/${report._id}`,
    });
  } else if (remarksChangedEntry && report.adminRemarks) {
    await createUserNotification({
      userId: report.user,
      type: 'report_remark',
      title: `New response on ${report.reportId}`,
      message: report.adminRemarks.slice(0, 180),
      link: `/reports/${report._id}`,
    });
  }

  const refreshed = await Report.findById(report._id)
    .populate('department', 'name isActive')
    .populate('user', 'fullName email')
    .populate('assignedTo', 'fullName email');

  return refreshed.toJSON();
}

export async function listDepartmentsWithCounts() {
  const [departments, counts, sugCounts] = await Promise.all([
    Department.find()
      .populate('inCharge', 'fullName email')
      .sort({ displayOrder: 1, name: 1 }),
    Report.aggregate([
      { $match: { isArchived: false } },
      {
        $group: {
          _id: '$department',
          totalReports: { $sum: 1 },
          openReports: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Rejected', 'Archived']] }, 0, 1],
            },
          },
          resolvedReports: {
            $sum: {
              $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0],
            },
          },
          avgMs: {
            $avg: {
              $cond: [
                { $ne: ['$resolvedAt', null] },
                { $subtract: ['$resolvedAt', '$createdAt'] },
                null,
              ],
            },
          },
        },
      },
    ]),
    Suggestion.aggregate([
      { $group: { _id: '$department', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c]));
  const sugMap = new Map(sugCounts.map((s) => [String(s._id), s.count]));

  return departments.map((dept) => {
    const c = countMap.get(String(dept._id));
    const totalReports = c?.totalReports || 0;
    const resolvedReports = c?.resolvedReports || 0;
    return {
      id: String(dept._id),
      name: dept.name,
      description: dept.description,
      inChargeId: dept.inCharge ? String(dept.inCharge._id) : null,
      inChargeName: dept.inCharge?.fullName || null,
      inChargeEmail: dept.inCharge?.email || null,
      isActive: dept.isActive,
      totalReports,
      openReports: c?.openReports || 0,
      resolvedReports,
      resolutionRate:
        totalReports > 0 ? Math.round((resolvedReports / totalReports) * 100) : 0,
      avgResolutionHours: c?.avgMs ? Number((c.avgMs / 3600000).toFixed(1)) : 0,
      totalSuggestions: sugMap.get(String(dept._id)) || 0,
      createdAt: dept.createdAt,
      updatedAt: dept.updatedAt,
    };
  });
}

export async function getDepartmentReportsAdmin(departmentId) {
  const dept = await Department.findById(departmentId).populate('inCharge', 'fullName email');
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  const [reports, suggestions] = await Promise.all([
    Report.find({ department: dept._id })
      .populate('user', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(50),
    Suggestion.find({ department: dept._id })
      .populate('user', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(50),
  ]);

  return {
    department: dept.toJSON(),
    reports: reports.map((r) => r.toJSON()),
    suggestions: suggestions.map((s) => s.toJSON()),
  };
}

export async function createDepartment(adminUser, { name, description, inChargeId, isActive }) {
  if (inChargeId) {
    const userExists = await User.exists({ _id: inChargeId, isActive: true });
    if (!userExists) {
      throw new ApiError(400, 'Selected in-charge user does not exist or is inactive.');
    }
  }

  const created = await Department.create({
    name: name.trim(),
    description: (description || '').trim(),
    inCharge: inChargeId || null,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  });

  await recordActivityLog({
    entityType: 'department',
    entityId: created._id,
    entityLabel: created.name,
    performedBy: adminUser._id,
    action: 'Department Created',
    newValue: created.isActive ? 'Active' : 'Inactive',
  });

  return created.toJSON();
}

export async function updateDepartment(adminUser, departmentId, updates) {
  const dept = await Department.findById(departmentId);
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  if (updates.inChargeId !== undefined) {
    if (updates.inChargeId) {
      const userExists = await User.exists({ _id: updates.inChargeId, isActive: true });
      if (!userExists) {
        throw new ApiError(400, 'Selected in-charge user does not exist or is inactive.');
      }
      dept.inCharge = updates.inChargeId;
    } else {
      dept.inCharge = null;
    }
  }

  const prevName = dept.name;
  const prevActive = dept.isActive;

  if (updates.name !== undefined) dept.name = updates.name.trim();
  if (updates.description !== undefined) dept.description = updates.description.trim();
  if (updates.isActive !== undefined) dept.isActive = Boolean(updates.isActive);

  await dept.save();

  await recordActivityLog({
    entityType: 'department',
    entityId: dept._id,
    entityLabel: dept.name,
    performedBy: adminUser._id,
    action:
      updates.isActive !== undefined && updates.isActive !== prevActive
        ? dept.isActive
          ? 'Department Activated'
          : 'Department Deactivated'
        : 'Department Updated',
    oldValue: prevName,
    newValue: dept.name,
  });

  return dept.toJSON();
}

export async function deleteDepartmentIfUnused(adminUser, departmentId) {
  const dept = await Department.findById(departmentId);
  if (!dept) {
    throw new ApiError(404, 'Department not found.');
  }

  const [reportRef, sugRef] = await Promise.all([
    Report.exists({ department: dept._id }),
    Suggestion.exists({ department: dept._id }),
  ]);

  if (reportRef || sugRef) {
    throw new ApiError(
      409,
      `Cannot delete department "${dept.name}" because existing reports or suggestions reference it. Deactivate it instead.`,
      'DEPARTMENT_IN_USE'
    );
  }

  const deptName = dept.name;
  const deptId = dept._id;
  await dept.deleteOne();

  await recordActivityLog({
    entityType: 'department',
    entityId: deptId,
    entityLabel: deptName,
    performedBy: adminUser._id,
    action: 'Department Deleted',
    oldValue: deptName,
  });
}

export async function listUsersWithCounts() {
  const [users, reportCounts, suggestionCounts] = await Promise.all([
    User.find({ role: 'user' }).sort({ createdAt: -1 }),
    Report.aggregate([
      {
        $group: {
          _id: '$user',
          reportCount: { $sum: 1 },
          openReportCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Rejected', 'Archived']] }, 0, 1],
            },
          },
        },
      },
    ]),
    Suggestion.aggregate([
      { $group: { _id: '$user', suggestionCount: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(reportCounts.map((c) => [String(c._id), c]));
  const sugMap = new Map(suggestionCounts.map((s) => [String(s._id), s.suggestionCount]));

  return users.map((u) => {
    const c = countMap.get(String(u._id));
    return {
      ...u.toJSON(),
      reportCount: c?.reportCount || 0,
      openReportCount: c?.openReportCount || 0,
      suggestionCount: sugMap.get(String(u._id)) || 0,
    };
  });
}

export async function getUserSubmissionHistoryAdmin(targetUserId) {
  const target = await User.findById(targetUserId);
  if (!target) {
    throw new ApiError(404, 'User not found.');
  }

  const [reports, suggestions] = await Promise.all([
    Report.find({ user: target._id })
      .populate('department', 'name')
      .sort({ createdAt: -1 })
      .limit(100),
    Suggestion.find({ user: target._id })
      .populate('department', 'name')
      .sort({ createdAt: -1 })
      .limit(100),
  ]);

  return {
    user: target.toJSON(),
    reports: reports.map((r) => r.toJSON()),
    suggestions: suggestions.map((s) => s.toJSON()),
  };
}

export async function manageUser(targetUserId, callerAdmin, updates) {
  const target = await User.findById(targetUserId);
  if (!target) {
    throw new ApiError(404, 'User not found.');
  }

  if (target.role !== 'user') {
    throw new ApiError(
      403,
      'Administrator accounts can only be modified by a Super Admin in Admin Management.',
      'FORBIDDEN_SUPER_ADMIN_ONLY'
    );
  }

  const prevActive = target.isActive;
  target.isActive = Boolean(updates.isActive);
  await target.save();

  if (prevActive !== target.isActive) {
    await recordActivityLog({
      entityType: 'user',
      entityId: target._id,
      entityLabel: target.email,
      performedBy: callerAdmin._id,
      action: target.isActive ? 'User Account Activated' : 'User Account Deactivated',
      oldValue: String(prevActive),
      newValue: String(target.isActive),
    });
  }

  return target.toJSON();
}

export async function listAdminAccounts() {
  const admins = await User.find({
    role: { $in: ['admin', 'super_admin'] },
  }).sort({ role: -1, createdAt: -1 });
  return admins.map((a) => a.toJSON());
}

export async function createAdminAccount(
  callerSuperAdmin,
  { fullName, email, password, permissions, isActive }
) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(
      409,
      'An account with this email already exists.',
      'EMAIL_EXISTS'
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const mergedPermissions = {
    ...DEFAULT_ADMIN_PERMISSIONS,
    ...(permissions || {}),
  };

  const created = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    passwordHash,
    authProvider: 'local',
    role: 'admin',
    permissions: mergedPermissions,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  });

  await recordActivityLog({
    entityType: 'admin',
    entityId: created._id,
    entityLabel: created.email,
    performedBy: callerSuperAdmin._id,
    action: 'Admin Account Created',
    newValue: 'admin',
  });

  return created.toJSON();
}

export async function updateAdminAccount(targetAdminId, callerSuperAdmin, updates) {
  if (String(targetAdminId) === String(callerSuperAdmin._id)) {
    if (updates.role === 'admin' || updates.isActive === false) {
      throw new ApiError(
        400,
        'Super Admins cannot demote or deactivate their own account.'
      );
    }
  }

  const target = await User.findById(targetAdminId);
  if (!target) {
    throw new ApiError(404, 'Administrator account not found.');
  }

  if (target.role === 'user') {
    throw new ApiError(
      400,
      'Selected account is a community member, not an administrator.'
    );
  }

  if (
    target.role === 'super_admin' &&
    (updates.role === 'admin' || updates.isActive === false)
  ) {
    const remainingSupers = await User.countDocuments({
      _id: { $ne: target._id },
      role: 'super_admin',
      isActive: true,
    });
    if (remainingSupers < 1) {
      throw new ApiError(
        400,
        'At least one active Super Admin must remain in the portal.'
      );
    }
  }

  const logs = [];

  if (updates.role !== undefined && updates.role !== target.role) {
    logs.push({
      entityType: 'admin',
      entityId: target._id,
      entityLabel: target.email,
      performedBy: callerSuperAdmin._id,
      action: 'Admin Role Updated',
      oldValue: target.role,
      newValue: updates.role,
    });
    target.role = updates.role;
    if (updates.role === 'super_admin') {
      target.permissions = { ...ALL_ADMIN_PERMISSIONS };
    }
  }

  if (updates.isActive !== undefined && Boolean(updates.isActive) !== target.isActive) {
    logs.push({
      entityType: 'admin',
      entityId: target._id,
      entityLabel: target.email,
      performedBy: callerSuperAdmin._id,
      action: updates.isActive
        ? 'Admin Account Activated'
        : 'Admin Account Deactivated',
      oldValue: String(target.isActive),
      newValue: String(updates.isActive),
    });
    target.isActive = Boolean(updates.isActive);
  }

  if (updates.permissions !== undefined && target.role === 'admin') {
    const prevPerms = target.permissions?.toObject
      ? target.permissions.toObject()
      : { ...(target.permissions || DEFAULT_ADMIN_PERMISSIONS) };
    target.permissions = { ...prevPerms, ...updates.permissions };
    logs.push({
      entityType: 'admin',
      entityId: target._id,
      entityLabel: target.email,
      performedBy: callerSuperAdmin._id,
      action: 'Admin Permissions Updated',
      oldValue: JSON.stringify(prevPerms),
      newValue: JSON.stringify(target.permissions),
    });
  }

  await target.save();
  await recordActivityLogs(logs);
  return target.toJSON();
}

export async function listRecentActivityLogs({ limit = 50, entityType = 'ALL' } = {}) {
  return queryActivityLogs({ limit, entityType });
}

export async function updatePortalSettings(adminUserId, values) {
  const updated = await PortalSettings.findOneAndUpdate(
    { key: 'portal_settings' },
    {
      portalName: values.portalName.trim(),
      contactEmail: values.contactEmail.trim(),
      contactPhone: (values.contactPhone || '').trim(),
      officeHours: values.officeHours.trim(),
      communityNotice: (values.communityNotice || '').trim(),
      allowAnonymousReporting: Boolean(values.allowAnonymousReporting),
      updatedBy: adminUserId,
    },
    { returnDocument: 'after', upsert: true, runValidators: true }
  );

  await recordActivityLog({
    entityType: 'settings',
    entityId: updated._id,
    entityLabel: updated.portalName,
    performedBy: adminUserId,
    action: 'Portal Settings Updated',
    newValue: updated.contactEmail,
  });

  return updated.toJSON();
}
