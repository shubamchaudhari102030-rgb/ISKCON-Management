import { Department } from '../models/Department.js';
import { Suggestion } from '../models/Suggestion.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { generateUniqueSuggestionId } from '../utils/reportIdGenerator.js';
import { recordActivityLog, recordActivityLogs } from './activityLogService.js';
import { createUserNotification } from './notificationService.js';

function sanitizeSuggestionForUser(json) {
  const clone = { ...json };
  delete clone.internalRemarks;
  return clone;
}

export async function createSuggestion(userId, payload) {
  const department = await Department.findById(payload.departmentId);
  if (!department || !department.isActive) {
    throw new ApiError(
      400,
      'Selected department is inactive or does not exist.',
      'INVALID_DEPARTMENT'
    );
  }

  const suggestionId = await generateUniqueSuggestionId();

  const created = await Suggestion.create({
    suggestionId,
    user: userId,
    department: department._id,
    title: payload.title.trim(),
    description: payload.description.trim(),
    anonymous: Boolean(payload.anonymous),
    status: 'Submitted',
    adminResponse: null,
    internalRemarks: null,
  });

  await recordActivityLog({
    entityType: 'suggestion',
    entityId: created._id,
    entityLabel: created.suggestionId,
    performedBy: userId,
    action: 'Suggestion Submitted',
    newValue: 'Submitted',
  });

  const populated = await Suggestion.findById(created._id).populate(
    'department',
    'name isActive'
  );
  return sanitizeSuggestionForUser(populated.toJSON());
}

export async function getMySuggestions(userId, query) {
  const filter = { user: userId };

  if (query.status && query.status !== 'ALL') {
    filter.status = query.status;
  }
  if (query.departmentId && query.departmentId !== 'ALL') {
    filter.department = query.departmentId;
  }
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    filter.$or = [
      { suggestionId: regex },
      { title: regex },
      { description: regex },
    ];
  }

  const skip = (query.page - 1) * query.pageSize;

  const [rows, totalCount] = await Promise.all([
    Suggestion.find(filter)
      .populate('department', 'name isActive')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.pageSize),
    Suggestion.countDocuments(filter),
  ]);

  const suggestions = rows.map((row) => sanitizeSuggestionForUser(row.toJSON()));
  return { suggestions, totalCount };
}

export async function listAllSuggestions(query) {
  const filter = {};

  if (query.status && query.status !== 'ALL') {
    filter.status = query.status;
  }
  if (query.departmentId && query.departmentId !== 'ALL') {
    filter.department = query.departmentId;
  }
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const matchedUsers = await User.find({
      $or: [{ fullName: regex }, { email: regex }],
    })
      .select('_id')
      .limit(50);
    const matchedIds = matchedUsers.map((u) => u._id);

    filter.$or = [
      { suggestionId: regex },
      { title: regex },
      { description: regex },
      ...(matchedIds.length > 0 ? [{ user: { $in: matchedIds } }] : []),
    ];
  }

  const skip = (query.page - 1) * query.pageSize;

  const [rows, totalCount] = await Promise.all([
    Suggestion.find(filter)
      .populate('department', 'name isActive')
      .populate('user', 'fullName email')
      .populate('reviewedBy', 'fullName email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.pageSize),
    Suggestion.countDocuments(filter),
  ]);

  return {
    suggestions: rows.map((r) => r.toJSON()),
    totalCount,
  };
}

export async function updateSuggestionWithAudit(suggestionObjectId, adminUser, updates) {
  const suggestion = await Suggestion.findById(suggestionObjectId);
  if (!suggestion) {
    throw new ApiError(404, 'Suggestion not found.');
  }

  const logEntries = [];

  if (updates.status !== undefined && updates.status !== suggestion.status) {
    logEntries.push({
      entityType: 'suggestion',
      entityId: suggestion._id,
      entityLabel: suggestion.suggestionId,
      performedBy: adminUser._id,
      action: 'Suggestion Status Changed',
      oldValue: suggestion.status,
      newValue: updates.status,
    });

    if (updates.status === 'Implemented' && !suggestion.implementedAt) {
      suggestion.implementedAt = new Date();
    } else if (updates.status !== 'Implemented' && suggestion.status === 'Implemented') {
      suggestion.implementedAt = null;
    }

    suggestion.status = updates.status;
  }

  if (
    updates.departmentId !== undefined &&
    String(updates.departmentId) !== String(suggestion.department)
  ) {
    const [oldDept, newDept] = await Promise.all([
      Department.findById(suggestion.department),
      Department.findById(updates.departmentId),
    ]);
    if (!newDept) {
      throw new ApiError(400, 'Target department does not exist.');
    }
    logEntries.push({
      entityType: 'suggestion',
      entityId: suggestion._id,
      entityLabel: suggestion.suggestionId,
      performedBy: adminUser._id,
      action: 'Suggestion Department Updated',
      oldValue: oldDept?.name || null,
      newValue: newDept.name,
    });
    suggestion.department = newDept._id;
  }

  if (updates.adminResponse !== undefined) {
    const nextVal = updates.adminResponse?.trim() || null;
    const prevVal = suggestion.adminResponse?.trim() || null;
    if (nextVal !== prevVal) {
      logEntries.push({
        entityType: 'suggestion',
        entityId: suggestion._id,
        entityLabel: suggestion.suggestionId,
        performedBy: adminUser._id,
        action: 'Suggestion Response Updated',
        oldValue: prevVal ? prevVal.slice(0, 200) : null,
        newValue: nextVal ? nextVal.slice(0, 200) : 'Cleared',
      });
      suggestion.adminResponse = nextVal;
    }
  }

  if (updates.internalRemarks !== undefined) {
    const nextVal = updates.internalRemarks?.trim() || null;
    const prevVal = suggestion.internalRemarks?.trim() || null;
    if (nextVal !== prevVal) {
      logEntries.push({
        entityType: 'suggestion',
        entityId: suggestion._id,
        entityLabel: suggestion.suggestionId,
        performedBy: adminUser._id,
        action: 'Suggestion Internal Remarks Updated',
        oldValue: prevVal ? prevVal.slice(0, 200) : null,
        newValue: nextVal ? nextVal.slice(0, 200) : 'Cleared',
      });
      suggestion.internalRemarks = nextVal;
    }
  }

  suggestion.reviewedBy = adminUser._id;
  suggestion.reviewedAt = new Date();
  await suggestion.save();

  await recordActivityLogs(logEntries);

  const sugStatusChanged = logEntries.find(
    (e) => e.action === 'Suggestion Status Changed'
  );
  const sugResponseChanged = logEntries.find(
    (e) => e.action === 'Suggestion Response Updated'
  );

  if (sugStatusChanged) {
    await createUserNotification({
      userId: suggestion.user,
      type: 'suggestion_status',
      title: `Suggestion ${suggestion.suggestionId}: ${suggestion.status}`,
      message: `Your suggestion "${suggestion.title}" is now marked as ${suggestion.status}.`,
      link: '/my-reports?tab=suggestions',
    });
  } else if (sugResponseChanged && suggestion.adminResponse) {
    await createUserNotification({
      userId: suggestion.user,
      type: 'suggestion_status',
      title: `Response on suggestion ${suggestion.suggestionId}`,
      message: suggestion.adminResponse.slice(0, 180),
      link: '/my-reports?tab=suggestions',
    });
  }

  const refreshed = await Suggestion.findById(suggestion._id)
    .populate('department', 'name isActive')
    .populate('user', 'fullName email')
    .populate('reviewedBy', 'fullName email');

  return refreshed.toJSON();
}
