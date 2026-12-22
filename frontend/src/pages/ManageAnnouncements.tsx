import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Megaphone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal } from '@/components/common/ConfirmModal';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { CardListSkeleton } from '@/components/common/LoadingSkeleton';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { useDepartments } from '@/hooks/useDepartments';
import {
  createAnnouncementAdmin,
  deleteAnnouncementAdmin,
  fetchAllAnnouncementsAdmin,
  updateAnnouncementAdmin,
} from '@/services/announcementService';
import type { Announcement, AnnouncementCategory } from '@/types/api';
import { ANNOUNCEMENT_CATEGORIES } from '@/utils/constants';
import { formatAppError } from '@/utils/errors';
import { formatDateTime } from '@/utils/format';

export function ManageAnnouncements() {
  const { departments } = useDepartments({ activeOnly: false });
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingDoc, setEditingDoc] = useState<Announcement | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('General');
  const [departmentId, setDepartmentId] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAnnouncements = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const list = await fetchAllAnnouncementsAdmin();
      setAnnouncements(list);
    } catch (err) {
      setError(formatAppError(err, 'Unable to load announcements.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  const openCreate = () => {
    setModalMode('create');
    setEditingDoc(null);
    setTitle('');
    setContent('');
    setCategory('General');
    setDepartmentId('');
    setIsPublished(true);
  };

  const openEdit = (ann: Announcement) => {
    setModalMode('edit');
    setEditingDoc(ann);
    setTitle(ann.title);
    setContent(ann.content);
    setCategory(ann.category);
    setDepartmentId(String(ann.department?.id || ann.department?._id || ''));
    setIsPublished(ann.isPublished);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3 || content.trim().length < 10) {
      toast.error('Please enter a valid title (min 3 chars) and message (min 10 chars).');
      return;
    }

    setSaving(true);
    try {
      if (modalMode === 'create') {
        await createAnnouncementAdmin({
          title,
          content,
          category,
          departmentId: departmentId || null,
          isPublished,
        });
        toast.success('Announcement created.');
      } else if (modalMode === 'edit' && editingDoc) {
        await updateAnnouncementAdmin(editingDoc.id, {
          title,
          content,
          category,
          departmentId: departmentId || null,
          isPublished,
        });
        toast.success('Announcement updated.');
      }
      setModalMode(null);
      await loadAnnouncements();
    } catch (err) {
      toast.error(formatAppError(err, 'Failed to save announcement.'));
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (ann: Announcement) => {
    try {
      await updateAnnouncementAdmin(ann.id, { isPublished: !ann.isPublished });
      toast.success(
        ann.isPublished
          ? 'Announcement unpublished (hidden from user dashboards).'
          : 'Announcement published to all user dashboards.'
      );
      await loadAnnouncements();
    } catch (err) {
      toast.error(formatAppError(err, 'Failed to update publish state.'));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAnnouncementAdmin(deleteTarget.id);
      toast.success('Announcement deleted cleanly.');
      setDeleteTarget(null);
      await loadAnnouncements();
    } catch (err) {
      toast.error(formatAppError(err, 'Failed to delete announcement.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AdminLayout
      title="Announcement Management"
      subtitle="Create, publish, unpublish, and manage official community announcements"
      actions={
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#23533F]"
        >
          <Plus className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
          New Announcement
        </button>
      }
    >
      {isLoading ? (
        <CardListSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadAnnouncements()} />
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements yet"
          description="Published announcements appear prominently on every devotee's dashboard."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="rounded-xl bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white"
            >
              Create First Announcement
            </button>
          }
        />
      ) : (
        <div className="space-y-4">
          {announcements.map((ann) => (
            <div
              key={ann.id}
              className={`card-elevated p-5 ${
                ann.isPublished ? 'border-[#D4AF37]/50 bg-white' : 'bg-stone-50/70'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        ann.isPublished
                          ? 'bg-[#F0FDF4] text-[#16A34A]'
                          : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {ann.isPublished ? 'Published' : 'Draft'}
                    </span>
                    <span className="rounded-md bg-[#FAF3DC] px-2 py-0.5 text-[11px] font-semibold text-[#8F6F12]">
                      {ann.category}
                    </span>
                    {ann.department?.name ? (
                      <span className="rounded-md bg-[#F2F7F4] px-2 py-0.5 text-[11px] font-medium text-[#1B4332]">
                        {ann.department.name}
                      </span>
                    ) : null}
                  </div>
                  <h2 className="mt-2 text-base font-bold text-[#1F2937]">{ann.title}</h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleTogglePublish(ann)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                      ann.isPublished
                        ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'border-green-200 bg-[#F0FDF4] text-[#16A34A] hover:bg-green-100'
                    }`}
                  >
                    {ann.isPublished ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        Unpublish
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        Publish
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(ann)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAE6] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#F2F7F4]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ann)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-[#374151]">
                {ann.content}
              </p>

              <p className="mt-3 text-[11px] text-[#6B7280]">
                Created {formatDateTime(ann.createdAt)}
                {ann.publishedAt ? ` · Published ${formatDateTime(ann.publishedAt)}` : ''}
              </p>
            </div>
          ))}
        </div>
      )}

      {modalMode ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
              <h2 className="text-base font-bold text-[#1B4332]">
                {modalMode === 'create' ? 'Create Announcement' : 'Edit Announcement'}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F2F7F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Title <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Water Supply Maintenance Schedule"
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as AnnouncementCategory)}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2.5 text-sm"
                  >
                    {ANNOUNCEMENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Department (Optional)
                  </label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2.5 text-sm"
                  >
                    <option value="">All Community</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Message Content <span className="text-[#DC2626]">*</span>
                </label>
                <textarea
                  rows={5}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write clear announcement details for temple devotees and residents..."
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-[#1F2937]">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="h-4 w-4 rounded text-[#1B4332]"
                />
                Publish immediately to all user dashboards
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-xl border border-[#E5EAE6] px-4 py-2 text-xs font-semibold text-[#4B5563]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-5 py-2 text-xs font-semibold text-white hover:bg-[#23533F]"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  {modalMode === 'create' ? 'Create Announcement' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Announcement?"
        description={`Are you sure you want to permanently remove "${deleteTarget?.title ?? ''}"?`}
        confirmLabel="Delete Announcement"
        variant="danger"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void confirmDelete()}
      />
    </AdminLayout>
  );
}
