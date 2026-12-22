import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  History,
  MessageSquareText,
  Paperclip,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { AttachmentPreviewModal } from '@/components/common/AttachmentPreviewModal';
import { ErrorState } from '@/components/common/ErrorState';
import { PageLoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { useAuth } from '@/contexts/AuthContext';
import { fetchReportDetails, getAttachmentSignedUrl } from '@/services/reportService';
import type { Report, ReportAttachment, ReportTimelineEntry } from '@/types/api';
import { formatAppError } from '@/utils/errors';
import { formatDateTime, formatFileSize } from '@/utils/format';

export function ReportDetails() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();

  const [report, setReport] = useState<Report | null>(null);
  const [timeline, setTimeline] = useState<ReportTimelineEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [previewAttachment, setPreviewAttachment] = useState<ReportAttachment | null>(
    null
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!id) {
      setError('Invalid report identifier.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const data = await fetchReportDetails(id);
      setReport(data.report);
      setTimeline(data.timeline);
    } catch (err) {
      setError(
        formatAppError(
          err,
          'Report not found or you are not authorized to view it.'
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  const handleOpenAttachment = async (attachment: ReportAttachment) => {
    if (!report) return;
    try {
      const signed = await getAttachmentSignedUrl(report.id, attachment.id);
      setPreviewAttachment(attachment);
      setPreviewUrl(signed);
    } catch (err) {
      toast.error(formatAppError(err, 'Unable to generate secure attachment link.'));
    }
  };

  const submitter =
    report && typeof report.user === 'object' ? report.user : null;
  const assignee =
    report && report.assignedTo && typeof report.assignedTo === 'object'
      ? report.assignedTo
      : null;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={isAdmin ? '/admin/reports' : '/my-reports'}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B4332] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {isAdmin ? 'Back to All Reports' : 'Back to My Reports'}
          </Link>

          {isAdmin && report ? (
            <Link
              to={`/admin/reports?open=${report.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#23533F]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
              Manage in Admin Console
            </Link>
          ) : null}
        </div>

        {isLoading ? (
          <PageLoadingSkeleton />
        ) : error || !report ? (
          <ErrorState
            title="Report Unavailable"
            message={error ?? 'Report could not be loaded.'}
            onRetry={() => void loadDetails()}
          />
        ) : (
          <div className="space-y-6">
            <div className="card-elevated p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5EAE6] pb-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#F2F7F4] px-3 py-1 font-mono text-sm font-bold tracking-wider text-[#1B4332]">
                      {report.reportId}
                    </span>
                    <StatusBadge status={report.status} />
                    <PriorityBadge priority={report.priority} />
                  </div>
                  <h1 className="mt-3 text-xl font-bold text-[#1F2937]">
                    {report.title || 'Community Report'}
                  </h1>
                  <p className="mt-1 text-xs font-medium text-[#52796F]">
                    {report.department?.name ?? 'Department'} · {report.reportType}
                  </p>
                </div>

                {report.anonymous ? (
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3E2DD] bg-[#F2F7F4] px-3 py-1.5 text-xs font-medium text-[#1B4332]">
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Identity hidden from department members
                  </span>
                ) : null}
              </div>

              {/* Report Lifecycle Tracker */}
              <div className="mt-5 rounded-xl border border-[#E5EAE6] bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Resolution Lifecycle
                </p>
                {report.status === 'Rejected' ? (
                  <div className="mt-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
                    This report was marked as Rejected. Check Administrator Remarks below for
                    details.
                  </div>
                ) : report.status === 'Archived' ? (
                  <div className="mt-2 rounded-lg border border-stone-300 bg-stone-100 px-3.5 py-2.5 text-xs font-semibold text-stone-700">
                    This report has been archived in permanent portal records.
                  </div>
                ) : (
                  <>
                    {report.status === 'Reopened' ? (
                      <div className="mt-2 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800">
                        This report was reopened for follow-up action.
                      </div>
                    ) : null}
                    <ol className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
                      {(['Submitted', 'Pending', 'In Progress', 'Resolved'] as const).map(
                        (stage, idx) => {
                          const stages = ['Submitted', 'Pending', 'In Progress', 'Resolved'];
                          const normalizedStatus =
                            report.status === 'Reopened' ? 'Pending' : report.status;
                          const activeIdx = stages.indexOf(normalizedStatus);
                          const completed = activeIdx >= idx;
                          return (
                            <li key={stage} className="flex flex-col items-center gap-1.5">
                              <div
                                className={`h-2 w-full rounded-full ${
                                  completed ? 'bg-[#1B4332]' : 'bg-[#E5EAE6]'
                                }`}
                              />
                              <span
                                className={
                                  completed
                                    ? 'font-semibold text-[#1B4332]'
                                    : 'text-[#6B7280]'
                                }
                              >
                                {stage}
                              </span>
                            </li>
                          );
                        }
                      )}
                    </ol>
                  </>
                )}
              </div>

              <div className="mt-5 grid gap-4 rounded-xl bg-[#F8FAF8] p-4 text-xs sm:grid-cols-3">
                <div className="flex items-start gap-2">
                  <Calendar className="mt-0.5 h-4 w-4 text-[#52796F]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#6B7280]">Submitted On</p>
                    <p className="mt-0.5 font-medium text-[#1F2937]">
                      {formatDateTime(report.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-4 w-4 text-[#52796F]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#6B7280]">Last Updated</p>
                    <p className="mt-0.5 font-medium text-[#1F2937]">
                      {formatDateTime(report.updatedAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-[#52796F]" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-[#6B7280]">Resolved At</p>
                    <p className="mt-0.5 font-medium text-[#1F2937]">
                      {report.resolvedAt ? formatDateTime(report.resolvedAt) : 'Pending'}
                    </p>
                  </div>
                </div>
              </div>

              {isAdmin && submitter ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E9D796] bg-[#FDFBF2] px-4 py-3 text-xs">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-[#B89322]" aria-hidden="true" />
                    <span>
                      <strong>Submitted By (Admin View):</strong> {submitter.fullName} (
                      {submitter.email})
                    </span>
                  </div>
                  {assignee ? (
                    <span className="font-medium text-[#1B4332]">
                      Assigned to: {assignee.fullName}
                    </span>
                  ) : null}
                </div>
              ) : null}

              <div className="mt-6">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Report Description
                </h2>
                <div className="mt-2 whitespace-pre-wrap rounded-xl border border-[#E5EAE6] bg-white p-4 text-sm leading-relaxed text-[#1F2937]">
                  {report.description}
                </div>
              </div>

              <div className="mt-6">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  <MessageSquareText className="h-4 w-4 text-[#52796F]" aria-hidden="true" />
                  Administrator Remarks
                </h2>
                {report.adminRemarks ? (
                  <div className="mt-2 whitespace-pre-wrap rounded-xl border border-[#D3E2DD] bg-[#F2F7F4] p-4 text-sm leading-relaxed text-[#1F2937]">
                    {report.adminRemarks}
                  </div>
                ) : (
                  <p className="mt-2 text-xs italic text-[#6B7280]">
                    No administrator remarks added yet.
                  </p>
                )}
              </div>

              <div className="mt-6">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  <Paperclip className="h-4 w-4 text-[#52796F]" aria-hidden="true" />
                  Attachments ({report.attachments?.length ?? 0})
                </h2>
                {report.attachments && report.attachments.length > 0 ? (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {report.attachments.map((att) => (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => void handleOpenAttachment(att)}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3 text-left transition hover:border-[#52796F] hover:bg-[#F2F7F4]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileText className="h-5 w-5 shrink-0 text-[#1B4332]" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#1F2937]">
                              {att.fileName}
                            </p>
                            <p className="text-[11px] text-[#6B7280]">
                              {formatFileSize(att.fileSize)}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#1B4332]">
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs italic text-[#6B7280]">
                    No files attached to this report.
                  </p>
                )}
              </div>
            </div>

            <div className="card-elevated p-6 sm:p-8">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
                <History className="h-4 w-4 text-[#52796F]" aria-hidden="true" />
                Activity & Status Timeline
              </h2>
              <ol className="mt-5 space-y-4 border-l-2 border-[#D3E2DD] pl-5">
                {timeline.map((item) => (
                  <li key={item.id} className="relative">
                    <span
                      className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#1B4332]"
                      aria-hidden="true"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1F2937]">{item.action}</p>
                      <span className="text-xs text-[#6B7280]">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </div>
                    {item.oldValue || item.newValue ? (
                      <p className="mt-1 text-xs text-[#4B5563]">
                        {item.oldValue ? (
                          <>
                            <span className="text-[#6B7280]">{item.oldValue}</span>
                            <span className="mx-1.5">→</span>
                          </>
                        ) : null}
                        <span className="font-semibold text-[#1B4332]">
                          {item.newValue}
                        </span>
                      </p>
                    ) : null}
                    <p className="mt-0.5 text-[11px] text-[#6B7280]">
                      Updated by: {item.actorLabel}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>

      <AttachmentPreviewModal
        attachment={previewAttachment}
        signedUrl={previewUrl}
        onClose={() => {
          setPreviewAttachment(null);
          setPreviewUrl(null);
        }}
      />
    </PublicLayout>
  );
}
