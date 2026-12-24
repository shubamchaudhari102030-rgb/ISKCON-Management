import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function createUserNotification({
  userId,
  type = 'system',
  title,
  message,
  link = '/dashboard',
}) {
  if (!userId) return null;
  try {
    return await Notification.create({
      user: userId,
      type,
      title: String(title).slice(0, 140),
      message: String(message).slice(0, 400),
      link: String(link).startsWith('/') ? String(link).slice(0, 200) : '/dashboard',
      isRead: false,
    });
  } catch {
    return null;
  }
}

export async function notifyActiveUsersAnnouncement(announcement) {
  try {
    const activeUsers = await User.find({ isActive: true })
      .select('_id')
      .limit(2000)
      .lean();
    if (!activeUsers.length) return;

    const docs = activeUsers.map((u) => ({
      user: u._id,
      type: 'announcement',
      title: `Announcement: ${String(announcement.title).slice(0, 120)}`,
      message: String(announcement.content).slice(0, 180),
      link: '/dashboard',
      isRead: false,
    }));
    await Notification.insertMany(docs, { ordered: false });
  } catch {
    // best-effort fan-out; never fail announcement publish
  }
}

export async function listMyNotifications(userId, limit = 25) {
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 25));
  const [rows, unreadCount] = await Promise.all([
    Notification.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(safeLimit),
    Notification.countDocuments({ user: userId, isRead: false }),
  ]);
  return {
    notifications: rows.map((r) => r.toJSON()),
    unreadCount,
  };
}

export async function markNotificationRead(userId, notificationId) {
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { $set: { isRead: true } },
    { returnDocument: 'after' }
  );
  if (!updated) {
    throw new ApiError(404, 'Notification not found.');
  }
  return updated.toJSON();
}

export async function markAllNotificationsRead(userId) {
  const result = await Notification.updateMany(
    { user: userId, isRead: false },
    { $set: { isRead: true } }
  );
  return { modifiedCount: result.modifiedCount || 0 };
}
