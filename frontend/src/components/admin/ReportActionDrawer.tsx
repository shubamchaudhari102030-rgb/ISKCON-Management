import { useEffect, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  History,
  Loader2,
  Lock,
  RotateCcw,
  Save,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { AttachmentPreviewModal } from '@/components/common/AttachmentPreviewModal';
import { ConfirmModal } from '@/components/common/ConfirmModal';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { updateAdminReport } from '@/services/adminService';
import { fetchReportDetails, getAttachmentSignedUrl } from '@/services/reportService';
import type {
  Department,
  DirectoryMember,
  Report,
  ReportAttachment,
  ReportModerationFlag,
  ReportPriority,
  ReportStatus,
  ReportTimelineEntry,
} from '@/types/api';
import {
  REPORT_MODERATION_FLAGS,
  REPORT_PRIORITIES,
  REPORT_STATUSES,
} from '@/utils/constants';
import { formatAppError } from '@/utils/errors';
import { formatDateTime, formatFileSize } from '@/utils/format';

interface ReportActionDrawerProps {
  report: Report | null;
  departments: Department[];
  members: DirectoryMember[];
  onClose: () => void;
  onUpdated: () => Promise<void>;
}

export function ReportActionDrawer({
  report,
  departments,
  members,
  onClose,
  onUpdated,
}: ReportActionDrawerProps) {
  const [status, setStatus] = useState<ReportStatus>('Submitted');
  const [priority, setPriority] = useState<ReportPriority>('Medium');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [assignedTo, setAssignedTo] = useState<string>('');
  const [moderationFlag, setModerationFlag] = useState<ReportModerationFlag>('None');
  const [adminRemarks, setAdminRemarks] = useState<string>('');
  const [internalRemarks, setInternalRemarks] = useState<string>('');
  const [timeline, setTimeline] = useState<ReportTimelineEntry[]>([]);
  const [loadingTimeline, setLoadingTimeline] = useState(false);
  const [saving, setSaving] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    variant: 'danger' | 'primary';
    overrides: { status?: ReportStatus; isArchived?: boolean };
  } | null>(null);

  const [previewAttachment, setPreviewAttachment] = useState<ReportAttachment | null>(
    null
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!report) return;
    setStatus(report.status);
    setPriority(report.priority);
    setDepartmentId(String(report.department?.id || report.department?._id || ''));
    const assigneeId =
      report.assignedTo && typeof report.assignedTo === 'object'
        ? String(report.assignedTo.id || report.assignedTo._id || '')
        : typeof report.assignedTo === 'string'
          ? report.assignedTo
          : '';
    setAssignedTo(assigneeId);
    setModerationFlag(report.moderationFlag ?? 'None');
    setAdminRemarks(report.adminRemarks ?? '');
    setInternalRemarks(report.internalRemarks ?? '');

    setLoadingTimeline(true);
    void fetchReportDetails(report.id)
      .then((res) => setTimeline(res.timeline))
      .catch(() => setTimeline([]))
      .finally(() => setLoadingTimeline(false));
  }, [report]);

  if (!report) return null;

  const submitter = typeof report.user === 'object' ? report.user : null;

  const executeSave = async (overrides?: {
    status?: ReportStatus;
    isArchived?: boolean;
  }) => {
    setSaving(true);
    try {
      const nextStatus = overrides?.status ?? status;
      await updateAdminReport({
        reportId: report.id,
        status: nextStatus,
        priority,
        departmentId,
        assignedTo: assignedTo || null,
        moderationFlag,
        adminRemarks: adminRemarks.trim() ? adminRemarks.trim() : null,
        internalRemarks: internalRemarks.trim() ? internalRemarks.trim() : null,
        isArchived: overrides?.isArchived,
      });

      toast.success(
        overrides?.isArchived === true
          ? 'Report archived securely.'
          : overrides?.isArchived === false
            ? 'Report restored from archive.'
            : 'Report updated and recorded in audit log.'
      );
      setConfirmAction(null);
      await onUpdated();
      onClose();
    } catch (err) {
      toast.error(formatAppError(err, 'Failed to update report.'));
    } finally {
      setSaving(false);
    }
  };

  const handleOpenAttachment = async (attachment: ReportAttachment) => {
    try {
      const signed = await getAttachmentSignedUrl(report.id, attachment.id);
      setPreviewAttachment(attachment);
      setPreviewUrl(signed);
    } catch (err) {
      toast.error(formatAppError(err, 'Unable to open attachment.'));
    }
  };

  const canReopen =
    report.status === 'Resolved' ||
    report.status === 'Rejected' ||
    report.status === 'Archived' ||
    report.isArchived;

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex justify-end bg-black/45 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label={`Manage report ${report.reportId}`}
        onClick={onClose}
      >
        <div
          className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between border-b border-[#E5EAE6] bg-[#F8FAF8] px-6 py-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-[#E8F1EC] px-2.5 py-1 font-mono text-xs font-bold text-[#1B4332]">
                  {report.reportId}
                </span>
                <StatusBadge status={report.status} />
                <PriorityBadge priority={report.priority} />
                {report.moderationFlag && report.moderationFlag !== 'None' ? (
                  <span className="rounded-md bg-red-100 px-2 py-0.5 text-[11px] font-semibold text-[#DC2626]">
                    Flagged: {report.moderationFlag}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-[#6B7280]">
                Submitted {formatDateTime(report.createdAt)}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close report management drawer"
              className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#E5EAE6] hover:text-[#1F2937]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto p-6">
            <div className="rounded-xl border border-[#E9D796] bg-[#FDFBF2] p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1B4332]">
                  <UserCheck className="h-4 w-4 text-[#B89322]" aria-hidden="true" />
                  Submitter Identity (Admin Visible)
                </div>
                {report.anonymous ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                    <EyeOff className="h-3 w-3" aria-hidden="true" />
                    Anonymous to Department Members
                  </span>
                ) : null}
              </div>
              <p className="mt-1.5 text-sm font-semibold text-[#1F2937]">
                {submitter?.fullName ?? 'Unknown User'}
              </p>
              <p className="text-xs text-[#6B7280]">{submitter?.email}</p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                {report.reportType} · Report Title & Description
              </h3>
              <p className="mt-2 text-base font-bold text-[#1F2937]">
                {report.title || 'Community Report'}
              </p>
              <div className="mt-2 whitespace-pre-wrap rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-4 text-sm leading-relaxed text-[#1F2937]">
                {report.description}
              </div>
            </div>

            {report.attachments && report.attachments.length > 0 ? (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Supporting Attachments ({report.attachments.length})
                </h3>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {report.attachments.map((att) => (
                    <button
                      key={att.id}
                      type="button"
                      onClick={() => void handleOpenAttachment(att)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#E5EAE6] bg-white p-3 text-left transition hover:border-[#1B4332] hover:bg-[#F2F7F4]"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-[#1B4332]" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#1F2937]">
                            {att.fileName}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">
                            {formatFileSize(att.fileSize)}
                          </p>
                        </div>
                      </div>
                      <Eye className="h-4 w-4 shrink-0 text-[#52796F]" />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="space-y-4 rounded-2xl border border-[#E5EAE6] bg-[#F8FAF8] p-5">
              <h3 className="text-sm font-bold text-[#1B4332]">
                Administrative Controls
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ReportStatus)}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-white px-3 py-2 text-sm text-[#1F2937] focus:border-[#1B4332] focus:outline-none"
                  >
                    {REPORT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as ReportPriority)}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-white px-3 py-2 text-sm text-[#1F2937] focus:border-[#1B4332] focus:outline-none"
                  >
                    {REPORT_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Department
                  </label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-white px-3 py-2 text-sm text-[#1F2937] focus:border-[#1B4332] focus:outline-none"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                        {!d.isActive ? ' (Inactive)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Assign In-Charge / Handler
                  </label>
                  <select
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-white px-3 py-2 text-sm text-[#1F2937] focus:border-[#1B4332] focus:outline-none"
                  >
                    <option value="">Unassigned</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName} ({m.role === 'super_admin' ? 'Super Admin' : m.role === 'admin' ? 'Admin' : 'Member'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Submission Moderation Flag (Duplicate / Inappropriate)
                  </label>
                  <select
                    value={moderationFlag}
                    onChange={(e) =>
                      setModerationFlag(e.target.value as ReportModerationFlag)
                    }
                    className="w-full rounded-xl border border-[#E5EAE6] bg-white px-3 py-2 text-sm text-[#1F2937] focus:border-[#1B4332] focus:outline-none"
                  >
                    {REPORT_MODERATION_FLAGS.map((flag) => (
                      <option key={flag} value={flag}>
                        {flag === 'None' ? 'None (Normal Submission)' : flag}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Admin Response (Visible to Submitter)
                </label>
                <textarea
                  rows={3}
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  placeholder="Provide action taken, guidance, or resolution notes visible to the devotee..."
                  className="w-full rounded-xl border border-[#E5EAE6] bg-white p-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[#1F2937]">
                  <Lock className="h-3.5 w-3.5 text-[#52796F]" aria-hidden="true" />
                  Internal Remarks (Admin Only — Never Shared With Users)
                </label>
                <textarea
                  rows={2}
                  value={internalRemarks}
                  onChange={(e) => setInternalRemarks(e.target.value)}
                  placeholder="Private administrative coordination notes or verification context..."
                  className="w-full rounded-xl border border-[#E9D796] bg-[#FDFBF2] p-3 text-sm text-[#1F2937] focus:border-[#B89322] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {status !== 'Pending' ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void executeSave({ status: 'Pending' })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Mark Pending
                  </button>
                ) : null}

                {status !== 'In Progress' ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void executeSave({ status: 'In Progress' })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#1B4332] transition hover:bg-emerald-100 disabled:opacity-60"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Mark In Progress
                  </button>
                ) : null}

                {status !== 'Resolved' ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void executeSave({ status: 'Resolved' })}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-green-200 bg-[#F0FDF4] px-3 py-1.5 text-xs font-semibold text-[#16A34A] transition hover:bg-green-100 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mark Resolved
                  </button>
                ) : null}

                {canReopen ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void executeSave({ status: 'Reopened', isArchived: false })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 transition hover:bg-blue-100 disabled:opacity-60"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reopen Report
                  </button>
                ) : null}

                {status !== 'Rejected' ? (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      setConfirmAction({
                        title: `Reject Report ${report.reportId}?`,
                        description:
                          'This marks the report as Rejected. Ensure you have added clear response remarks for the devotee.',
                        confirmLabel: 'Reject Report',
                        variant: 'danger',
                        overrides: { status: 'Rejected' },
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#DC2626] transition hover:bg-red-100 disabled:opacity-60"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                ) : null}

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (report.isArchived) {
                      void executeSave({ isArchived: false, status: 'Reopened' });
                    } else {
                      setConfirmAction({
                        title: `Archive Report ${report.reportId}?`,
                        description:
                          'Archiving moves the report out of the active queue while preserving audit history.',
                        confirmLabel: 'Archive Report',
                        variant: 'primary',
                        overrides: { isArchived: true, status: 'Archived' },
                      });
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAE6] bg-white px-3 py-1.5 text-xs font-semibold text-[#6B7280] transition hover:bg-stone-100 disabled:opacity-60"
                >
                  {report.isArchived ? (
                    <>
                      <ArchiveRestore className="h-3.5 w-3.5" />
                      Restore
                    </>
                  ) : (
                    <>
                      <Archive className="h-3.5 w-3.5" />
                      Archive
                    </>
                  )}
                </button>
              </div>
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                <History className="h-3.5 w-3.5 text-[#52796F]" aria-hidden="true" />
                Audit Trail
              </h3>
              {loadingTimeline ? (
                <p className="mt-2 text-xs text-[#6B7280]">Loading audit entries...</p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {timeline.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-xl border border-[#E5EAE6] bg-white px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1F2937]">{entry.action}</span>
                        <span className="text-[#6B7280]">
                          {formatDateTime(entry.createdAt)}
                        </span>
                      </div>
                      {entry.oldValue || entry.newValue ? (
                        <p className="mt-1 text-[#4B5563]">
                          {entry.oldValue ? `${entry.oldValue} → ` : ''}
                          <span className="font-medium text-[#1B4332]">
                            {entry.newValue}
                          </span>
                        </p>
                      ) : null}
                      <p className="mt-0.5 text-[11px] text-[#6B7280]">
                        By: {entry.actorLabel}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E5EAE6] bg-white px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E5EAE6] px-4 py-2 text-xs font-semibold text-[#4B5563] hover:bg-[#F8FAF8]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void executeSave()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#23533F] disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4 text-[#D4AF37]" />
              )}
              Save Changes
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={Boolean(confirmAction)}
        title={confirmAction?.title ?? ''}
        description={confirmAction?.description ?? ''}
        confirmLabel={confirmAction?.confirmLabel}
        variant={confirmAction?.variant ?? 'danger'}
        busy={saving}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction) {
            void executeSave(confirmAction.overrides);
          }
        }}
      />

      <AttachmentPreviewModal
        attachment={previewAttachment}
        signedUrl={previewUrl}
        onClose={() => {
          setPreviewAttachment(null);
          setPreviewUrl(null);
        }}
      />
    </>
  );
}
