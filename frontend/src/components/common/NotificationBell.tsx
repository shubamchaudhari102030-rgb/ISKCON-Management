import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Loader2 } from 'lucide-react';
import {
  fetchMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '@/services/notificationService';
import type { AppNotification } from '@/types/api';
import { formatDateTime } from '@/utils/format';

export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchMyNotifications(15);
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // keep silent so header never blocks UI if backend is temporarily offline
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) {
      void loadNotifications();
    }
  };

  const handleOpenItem = async (item: AppNotification) => {
    setOpen(false);
    if (!item.isRead) {
      try {
        await markNotificationAsRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // still navigate even if read state update fails transiently
      }
    }
    navigate(item.link || '/dashboard');
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore transient error
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] text-[#1B4332] transition hover:border-[#52796F]/40 hover:bg-white"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <>
          <div
            className="fixed inset-0 z-20"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="menu"
            className="absolute right-0 z-30 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-[#E5EAE6] bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5EAE6] bg-[#F8FAF8] px-4 py-3">
              <p className="text-xs font-bold text-[#1B4332]">
                Notifications ({unreadCount} unread)
              </p>
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={() => void handleMarkAll()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#52796F] hover:text-[#1B4332]"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Mark all read
                </button>
              ) : null}
            </div>

            <div className="max-h-80 overflow-y-auto">
              {loading && notifications.length === 0 ? (
                <div className="flex items-center justify-center py-8 text-xs text-[#6B7280]">
                  <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                  Loading...
                </div>
              ) : notifications.length === 0 ? (
                <p className="px-4 py-8 text-center text-xs text-[#6B7280]">
                  No notifications yet. Updates on your reports, suggestions, and
                  announcements appear here.
                </p>
              ) : (
                <ul className="divide-y divide-[#E5EAE6]">
                  {notifications.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => void handleOpenItem(item)}
                        className={`w-full px-4 py-3 text-left transition hover:bg-[#F8FAF8] ${
                          item.isRead ? 'bg-white' : 'bg-[#F2F7F4]/70'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                              item.isRead ? 'bg-transparent' : 'bg-[#D4AF37]'
                            }`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#1F2937]">
                              {item.title}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-[11px] text-[#6B7280]">
                              {item.message}
                            </p>
                            <p className="mt-1 text-[10px] text-[#9CA3AF]">
                              {formatDateTime(item.createdAt)}
                            </p>
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
