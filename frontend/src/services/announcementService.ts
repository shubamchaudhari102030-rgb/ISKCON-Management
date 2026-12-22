import { apiRequest } from '@/lib/apiClient';
import type { Announcement, AnnouncementCategory } from '@/types/api';

export async function fetchPublishedAnnouncements(): Promise<Announcement[]> {
  const res = await apiRequest<{ announcements: Announcement[] }>(
    '/portal/announcements',
    { auth: false }
  );
  return res.announcements ?? [];
}

export async function fetchAllAnnouncementsAdmin(): Promise<Announcement[]> {
  const res = await apiRequest<{ announcements: Announcement[] }>(
    '/admin/announcements'
  );
  return res.announcements ?? [];
}

export async function createAnnouncementAdmin(input: {
  title: string;
  content: string;
  category: AnnouncementCategory;
  departmentId?: string | null;
  isPublished: boolean;
}): Promise<Announcement> {
  const res = await apiRequest<{ announcement: Announcement }>('/admin/announcements', {
    method: 'POST',
    body: {
      title: input.title.trim(),
      content: input.content.trim(),
      category: input.category,
      departmentId: input.departmentId || null,
      isPublished: input.isPublished,
    },
  });
  return res.announcement;
}

export async function updateAnnouncementAdmin(
  id: string,
  input: {
    title?: string;
    content?: string;
    category?: AnnouncementCategory;
    departmentId?: string | null;
    isPublished?: boolean;
  }
): Promise<Announcement> {
  const res = await apiRequest<{ announcement: Announcement }>(
    `/admin/announcements/${id}`,
    {
      method: 'PATCH',
      body: input,
    }
  );
  return res.announcement;
}

export async function deleteAnnouncementAdmin(id: string): Promise<void> {
  await apiRequest(`/admin/announcements/${id}`, {
    method: 'DELETE',
  });
}
