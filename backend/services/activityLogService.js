import { ActivityLog } from '../models/ActivityLog.js';

export async function recordActivityLog({
  entityType,
  entityId = null,
  entityLabel = null,
  performedBy = null,
  action,
  oldValue = null,
  newValue = null,
  remarks = null,
}) {
  return ActivityLog.create({
    entityType,
    entityId,
    entityLabel: entityLabel ? String(entityLabel).slice(0, 180) : null,
    performedBy,
    action: String(action).slice(0, 140),
    oldValue: oldValue !== null && oldValue !== undefined ? String(oldValue).slice(0, 3000) : null,
    newValue: newValue !== null && newValue !== undefined ? String(newValue).slice(0, 3000) : null,
    remarks: remarks ? String(remarks).slice(0, 1000) : null,
  });
}

export async function recordActivityLogs(entries) {
  if (!entries || entries.length === 0) return [];
  const normalized = entries.map((e) => ({
    entityType: e.entityType,
    entityId: e.entityId || null,
    entityLabel: e.entityLabel ? String(e.entityLabel).slice(0, 180) : null,
    performedBy: e.performedBy || null,
    action: String(e.action).slice(0, 140),
    oldValue:
      e.oldValue !== null && e.oldValue !== undefined
        ? String(e.oldValue).slice(0, 3000)
        : null,
    newValue:
      e.newValue !== null && e.newValue !== undefined
        ? String(e.newValue).slice(0, 3000)
        : null,
    remarks: e.remarks ? String(e.remarks).slice(0, 1000) : null,
  }));
  return ActivityLog.insertMany(normalized);
}

export async function queryActivityLogs({
  limit = 50,
  entityType = 'ALL',
  entityId = null,
} = {}) {
  const filter = {};
  if (entityType && entityType !== 'ALL') {
    filter.entityType = entityType;
  }
  if (entityId) {
    filter.entityId = entityId;
  }

  const logs = await ActivityLog.find(filter)
    .populate('performedBy', 'fullName email role')
    .sort({ createdAt: -1 })
    .limit(limit);

  return logs.map((l) => ({
    id: String(l._id),
    entityType: l.entityType,
    entityId: l.entityId ? String(l.entityId) : null,
    entityLabel: l.entityLabel || l.entityType,
    action: l.action,
    oldValue: l.oldValue,
    newValue: l.newValue,
    remarks: l.remarks,
    actorId: l.performedBy ? String(l.performedBy._id) : null,
    actorName: l.performedBy?.fullName || 'System',
    actorEmail: l.performedBy?.email || null,
    actorRole: l.performedBy?.role || null,
    createdAt: l.createdAt,
  }));
}
