import { isAnyAdminRole } from '../middleware/authMiddleware.js';
import { Department } from '../models/Department.js';
import { Report } from '../models/Report.js';
import { ReportAttachment } from '../models/ReportAttachment.js';
import { ApiError } from '../utils/ApiError.js';
import { MAX_ATTACHMENTS_PER_REPORT } from '../utils/constants.js';
import { sanitizeFileName, validateUploadedFile } from '../utils/fileValidation.js';
import { generateUniqueReportId } from '../utils/reportIdGenerator.js';
import { queryActivityLogs, recordActivityLog } from './activityLogService.js';
import {
  deleteStoredAttachment,
  generateSignedAttachmentUrl,
  uploadPrivateAttachment,
} from './storageService.js';

function sanitizeReportForViewer(json, isAdminViewer) {
  if (!isAdminViewer) {
    const clone = { ...json };
    delete clone.internalRemarks;
    return clone;
  }
  return json;
}

async function attachMetadataToReports(reports, isAdminViewer = false) {
  if (!reports || reports.length === 0) return [];
  const reportIds = reports.map((r) => r._id);
  const allAttachments = await ReportAttachment.find({
    report: { $in: reportIds },
  }).sort({ createdAt: 1 });

  const grouped = new Map();
  for (const att of allAttachments) {
    const key = String(att.report);
    const list = grouped.get(key) || [];
    list.push(att.toJSON());
    grouped.set(key, list);
  }

  return reports.map((r) => {
    const rawObj = typeof r.toJSON === 'function' ? r.toJSON() : { ...r };
    const obj = sanitizeReportForViewer(rawObj, isAdminViewer);
    obj.attachments = grouped.get(String(r._id)) || [];
    return obj;
  });
}

export async function createReport(userId, payload) {
  const department = await Department.findById(payload.departmentId);
  if (!department || !department.isActive) {
    throw new ApiError(
      400,
      'Selected department is inactive or does not exist.',
      'INVALID_DEPARTMENT'
    );
  }

  const reportId = await generateUniqueReportId();

  // Enforce server-controlled initial state; never accept status/admin fields from user
  const created = await Report.create({
    reportId,
    user: userId,
    department: department._id,
    reportType: payload.reportType,
    title: payload.title.trim(),
    description: payload.description.trim(),
    priority: payload.priority || 'Medium',
    anonymous: Boolean(payload.anonymous),
    status: 'Submitted',
    adminRemarks: null,
    internalRemarks: null,
    moderationFlag: 'None',
    assignedTo: null,
    isArchived: false,
    archivedAt: null,
    resolvedAt: null,
  });

  await recordActivityLog({
    entityType: 'report',
    entityId: created._id,
    entityLabel: created.reportId,
    performedBy: userId,
    action: 'Report Submitted',
    newValue: 'Submitted',
  });

  const populated = await Report.findById(created._id).populate(
    'department',
    'name isActive'
  );
  const enriched = await attachMetadataToReports([populated], false);
  return enriched[0];
}

export async function addAttachmentsToReport(reportObjectId, userId, files) {
  if (!files || files.length === 0) {
    throw new ApiError(400, 'Please select at least one file to upload.');
  }

  const report = await Report.findById(reportObjectId);
  if (!report) {
    throw new ApiError(404, 'Report not found.');
  }

  if (!report.user.equals(userId)) {
    throw new ApiError(
      403,
      'Forbidden: you can only upload attachments to your own reports.'
    );
  }

  const existingCount = await ReportAttachment.countDocuments({ report: report._id });
  if (existingCount + files.length > MAX_ATTACHMENTS_PER_REPORT) {
    throw new ApiError(
      400,
      `Maximum of ${MAX_ATTACHMENTS_PER_REPORT} attachments allowed per report.`
    );
  }

  // Validate all files & magic bytes before storing any
  for (const file of files) {
    const errMsg = validateUploadedFile(file);
    if (errMsg) {
      throw new ApiError(400, errMsg, 'INVALID_ATTACHMENT');
    }
  }

  const savedAttachments = [];
  const uploadedStorage = [];

  try {
    for (const file of files) {
      const stored = await uploadPrivateAttachment(file, userId, report._id);
      uploadedStorage.push(stored);

      const doc = await ReportAttachment.create({
        report: report._id,
        uploadedBy: userId,
        fileName: sanitizeFileName(file.originalname),
        storageProvider: stored.storageProvider,
        storageKey: stored.storageKey,
        fileType: file.mimetype,
        fileSize: file.size,
      });
      savedAttachments.push(doc.toJSON());
    }
  } catch (err) {
    for (const item of uploadedStorage) {
      await deleteStoredAttachment(item.storageProvider, item.storageKey);
    }
    throw err;
  }

  return savedAttachments;
}

export async function getMyReports(userId, query) {
  const filter = {
    user: userId,
  };

  if (query.status && query.status !== 'ALL') {
    if (query.status === 'Archived') {
      filter.$or = [{ status: 'Archived' }, { isArchived: true }];
    } else {
      filter.status = query.status;
    }
  }

  if (query.departmentId && query.departmentId !== 'ALL') {
    filter.department = query.departmentId;
  }

  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const searchClauses = [{ reportId: regex }, { title: regex }, { description: regex }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClauses }];
      delete filter.$or;
    } else {
      filter.$or = searchClauses;
    }
  }

  const skip = (query.page - 1) * query.pageSize;
  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;

  const [rows, totalCount] = await Promise.all([
    Report.find(filter)
      .populate('department', 'name isActive')
      .sort({ createdAt: sortDirection })
      .skip(skip)
      .limit(query.pageSize),
    Report.countDocuments(filter),
  ]);

  const reports = await attachMetadataToReports(rows, false);
  return { reports, totalCount };
}

export async function getReportDetailsForViewer(reportObjectId, viewer) {
  const isAdmin = isAnyAdminRole(viewer.role);

  const query = Report.findById(reportObjectId).populate(
    'department',
    'name isActive'
  );

  if (isAdmin) {
    query
      .populate('user', 'fullName email')
      .populate('assignedTo', 'fullName email');
  }

  const report = await query;
  if (!report) {
    throw new ApiError(404, 'Report not found.');
  }

  const isOwner = String(report.user?._id || report.user) === String(viewer._id);
  if (!isOwner && !isAdmin) {
    throw new ApiError(
      403,
      'Forbidden: you do not have access to this report.',
      'FORBIDDEN_REPORT_ACCESS'
    );
  }

  const [enriched] = await attachMetadataToReports([report], isAdmin);

  const rawLogs = await queryActivityLogs({
    limit: 100,
    entityType: 'report',
    entityId: report._id,
  });

  // queryActivityLogs sorts descending; reverse chronologically for report timeline
  const chronological = [...rawLogs].reverse();

  const timeline = chronological.map((log) => {
    let actorLabel = 'System';
    if (isAdmin) {
      actorLabel = log.actorName || 'System';
    } else if (log.actorId && String(log.actorId) === String(viewer._id)) {
      actorLabel = 'You';
    } else if (log.actorId) {
      actorLabel = 'Portal Administrator';
    }

    return {
      id: log.id,
      reportId: String(report._id),
      action: log.action,
      oldValue: log.oldValue,
      newValue: log.newValue,
      remarks: isAdmin ? log.remarks : null,
      actorLabel,
      createdAt: log.createdAt,
    };
  });

  return { report: enriched, timeline };
}

export async function getAuthorizedAttachment(reportObjectId, attachmentId, viewer) {
  const report = await Report.findById(reportObjectId);
  if (!report) {
    throw new ApiError(404, 'Report not found.');
  }

  const isOwner = report.user.equals(viewer._id);
  const isAdmin = isAnyAdminRole(viewer.role);
  if (!isOwner && !isAdmin) {
    throw new ApiError(
      403,
      'Forbidden: you are not authorized to access this attachment.'
    );
  }

  const attachment = await ReportAttachment.findOne({
    _id: attachmentId,
    report: report._id,
  });

  if (!attachment) {
    throw new ApiError(404, 'Attachment not found.');
  }

  return attachment;
}

export async function getAttachmentSignedAccessUrl(reportObjectId, attachmentId, viewer) {
  const attachment = await getAuthorizedAttachment(
    reportObjectId,
    attachmentId,
    viewer
  );

  const signedUrl = generateSignedAttachmentUrl(attachment, viewer._id);
  return {
    signedUrl,
    fileName: attachment.fileName,
    fileType: attachment.fileType,
    expiresInSeconds: 120,
  };
}

export async function getDepartmentAssignedQueue(viewer) {
  const isAdmin = isAnyAdminRole(viewer.role);

  const managedDepts = await Department.find({ inCharge: viewer._id }).select('_id');
  const managedDeptIds = managedDepts.map((d) => d._id);

  if (!isAdmin && managedDeptIds.length === 0) {
    const anyAssigned = await Report.exists({
      assignedTo: viewer._id,
      isArchived: false,
    });
    if (!anyAssigned) {
      return [];
    }
  }

  const filter = { isArchived: false };
  if (!isAdmin) {
    filter.$or = [
      { department: { $in: managedDeptIds } },
      { assignedTo: viewer._id },
    ];
  }

  const reports = await Report.find(filter)
    .populate('department', 'name')
    .populate('user', 'fullName')
    .sort({ createdAt: -1 });

  return reports.map((r) => ({
    id: String(r._id),
    reportId: r.reportId,
    departmentId: String(r.department?._id || r.department),
    departmentName: r.department?.name || 'Department',
    reportType: r.reportType,
    title: r.title || 'Community Report',
    description: r.description,
    priority: r.priority,
    anonymous: r.anonymous,
    status: r.status,
    adminRemarks: r.adminRemarks,
    // Strictly hide submitter identity from department members when anonymous = true
    submitterDisplay:
      isAdmin
        ? r.user?.fullName || 'Devotee'
        : r.anonymous
          ? 'Anonymous Devotee'
          : r.user?.fullName || 'Community Member',
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    resolvedAt: r.resolvedAt,
  }));
}
