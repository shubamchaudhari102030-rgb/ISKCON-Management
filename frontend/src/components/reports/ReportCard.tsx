import { Link } from 'react-router-dom';
import {
  Calendar,
  ChevronRight,
  EyeOff,
  MessageSquareText,
  Paperclip,
} from 'lucide-react';
import { PriorityBadge } from '@/components/common/PriorityBadge';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { Report, ReportAttachment } from '@/types/api';
import { formatDateTime } from '@/utils/format';

interface ReportCardProps {
  report: Report;
  onPreviewAttachment: (reportId: string, attachment: ReportAttachment) => void;
}

export function ReportCard({ report, onPreviewAttachment }: ReportCardProps) {
  const attachments = report.attachments ?? [];

  return (
    <article className="card-elevated p-5 transition hover:border-[#52796F]/45 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-[#F2F7F4] px-2.5 py-1 font-mono text-xs font-bold tracking-wider text-[#1B4332]">
              {report.reportId}
            </span>
            <StatusBadge status={report.status} />
            <PriorityBadge priority={report.priority} />
            {report.anonymous ? (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#E5EAE6] bg-[#F8FAF8] px-2 py-0.5 text-[11px] font-medium text-[#6B7280]">
                <EyeOff className="h-3 w-3" aria-hidden="true" />
                Hidden from Dept.
              </span>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-[#6B7280]">
            <span className="font-semibold text-[#1F2937]">
              {report.department?.name ?? 'Department'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{report.reportType}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-[#52796F]" aria-hidden="true" />
              {formatDateTime(report.createdAt)}
            </span>
          </div>
        </div>

        <Link
          to={`/reports/${report.id}`}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-1.5 text-xs font-semibold text-[#1B4332] transition hover:border-[#52796F] hover:bg-[#E8F1EC]"
        >
          View Details
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <h2 className="mt-3 text-base font-bold text-[#1F2937]">
        {report.title || 'Community Report'}
      </h2>
      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-[#374151]">
        {report.description}
      </p>

      {report.adminRemarks ? (
        <div className="mt-4 rounded-xl border border-[#D3E2DD] bg-[#F2F7F4] p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1B4332]">
            <MessageSquareText className="h-3.5 w-3.5 text-[#52796F]" aria-hidden="true" />
            Admin Remarks
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#374151]">
            {report.adminRemarks}
          </p>
        </div>
      ) : null}

      {attachments.length > 0 ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E5EAE6] pt-3">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280]">
            <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
            Attachments:
          </span>
          {attachments.map((att) => (
            <button
              key={att.id}
              type="button"
              onClick={() => onPreviewAttachment(report.id, att)}
              className="inline-flex max-w-[200px] items-center gap-1.5 truncate rounded-lg border border-[#E5EAE6] bg-[#F8FAF8] px-2.5 py-1 text-xs font-medium text-[#1B4332] transition hover:bg-[#E8F1EC]"
            >
              <span className="truncate">{att.fileName}</span>
            </button>
          ))}
        </div>
      ) : null}
    </article>
  );
}
