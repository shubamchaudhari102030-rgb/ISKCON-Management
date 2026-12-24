import { Announcement } from '../models/Announcement.js';
import { Department } from '../models/Department.js';
import { ApiError } from '../utils/ApiError.js';
import { recordActivityLog } from './activityLogService.js';
import { notifyActiveUsersAnnouncement } from './notificationService.js';

export async function listPublishedAnnouncements() {
  const rows = await Announcement.find({ isPublished: true })
    .populate('department', 'name')
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(20);
  return rows.map((r) => r.toJSON());
}

export async function listAllAnnouncementsAdmin() {
  const rows = await Announcement.find()
    .populate('department', 'name')
    .populate('createdBy', 'fullName email')
    .populate('updatedBy', 'fullName email')
    .sort({ createdAt: -1 });
  return rows.map((r) => r.toJSON());
}

export async function createAnnouncement(adminUser, payload) {
  if (payload.departmentId) {
    const deptExists = await Department.exists({ _id: payload.departmentId });
    if (!deptExists) {
      throw new ApiError(400, 'Selected department does not exist.');
    }
  }

  const isPublished = Boolean(payload.isPublished);
  const created = await Announcement.create({
    title: payload.title.trim(),
    content: payload.content.trim(),
    category: payload.category || 'General',
    department: payload.departmentId || null,
    isPublished,
    publishedAt: isPublished ? new Date() : null,
    createdBy: adminUser._id,
    updatedBy: adminUser._id,
  });

  await recordActivityLog({
    entityType: 'announcement',
    entityId: created._id,
    entityLabel: created.title,
    performedBy: adminUser._id,
    action: isPublished ? 'Announcement Created & Published' : 'Announcement Draft Created',
    newValue: created.category,
  });

  if (isPublished) {
    await notifyActiveUsersAnnouncement(created);
  }

  const populated = await Announcement.findById(created._id)
    .populate('department', 'name')
    .populate('createdBy', 'fullName email');
  return populated.toJSON();
}

export async function updateAnnouncement(id, adminUser, updates) {
  const doc = await Announcement.findById(id);
  if (!doc) {
    throw new ApiError(404, 'Announcement not found.');
  }

  if (updates.departmentId !== undefined) {
    if (updates.departmentId) {
      const deptExists = await Department.exists({ _id: updates.departmentId });
      if (!deptExists) {
        throw new ApiError(400, 'Selected department does not exist.');
      }
      doc.department = updates.departmentId;
    } else {
      doc.department = null;
    }
  }

  const prevPublished = doc.isPublished;
  if (updates.title !== undefined) doc.title = updates.title.trim();
  if (updates.content !== undefined) doc.content = updates.content.trim();
  if (updates.category !== undefined) doc.category = updates.category;

  if (updates.isPublished !== undefined) {
    doc.isPublished = Boolean(updates.isPublished);
    if (doc.isPublished && !prevPublished) {
      doc.publishedAt = new Date();
    } else if (!doc.isPublished) {
      doc.publishedAt = null;
    }
  }

  doc.updatedBy = adminUser._id;
  await doc.save();

  let action = 'Announcement Updated';
  if (updates.isPublished !== undefined && updates.isPublished !== prevPublished) {
    action = updates.isPublished
      ? 'Announcement Published'
      : 'Announcement Unpublished';
  }

  await recordActivityLog({
    entityType: 'announcement',
    entityId: doc._id,
    entityLabel: doc.title,
    performedBy: adminUser._id,
    action,
    oldValue: String(prevPublished),
    newValue: String(doc.isPublished),
  });

  if (doc.isPublished && !prevPublished) {
    await notifyActiveUsersAnnouncement(doc);
  }

  const populated = await Announcement.findById(doc._id)
    .populate('department', 'name')
    .populate('createdBy', 'fullName email')
    .populate('updatedBy', 'fullName email');
  return populated.toJSON();
}

export async function deleteAnnouncement(id, adminUser) {
  const doc = await Announcement.findById(id);
  if (!doc) {
    throw new ApiError(404, 'Announcement not found.');
  }

  const title = doc.title;
  const docId = doc._id;
  await doc.deleteOne();

  await recordActivityLog({
    entityType: 'announcement',
    entityId: docId,
    entityLabel: title,
    performedBy: adminUser._id,
    action: 'Announcement Deleted',
    oldValue: title,
  });
}
