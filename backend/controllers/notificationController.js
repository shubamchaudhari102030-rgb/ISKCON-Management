import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/notificationService.js';

export async function getMyNotifications(req, res) {
  const result = await listMyNotifications(req.user._id, req.query.limit);
  res.status(200).json(result);
}

export async function readNotification(req, res) {
  const notification = await markNotificationRead(req.user._id, req.params.id);
  res.status(200).json({ notification });
}

export async function readAllNotifications(req, res) {
  const result = await markAllNotificationsRead(req.user._id);
  res.status(200).json(result);
}
