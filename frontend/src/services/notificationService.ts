import { apiRequest } from '@/lib/apiClient';
import type { AppNotification } from '@/types/api';

export async function fetchMyNotifications(limit = 20): Promise<{
  notifications: AppNotification[];
  unreadCount: number;
}> {
  return apiRequest<{ notifications: AppNotification[]; unreadCount: number }>(
    `/notifications?limit=${limit}`
  );
}

export async function markNotificationAsRead(
  notificationId: string
): Promise<AppNotification> {
  const res = await apiRequest<{ notification: AppNotification }>(
    `/notifications/${notificationId}/read`,
    { method: 'PATCH' }
  );
  return res.notification;
}

export async function markAllNotificationsAsRead(): Promise<void> {
  await apiRequest('/notifications/read-all', { method: 'PATCH' });
}
