import { Download, ExternalLink, FileText, X } from 'lucide-react';
import type { ReportAttachment } from '@/types/api';
import { formatFileSize } from '@/utils/format';

interface AttachmentPreviewModalProps {
  attachment: ReportAttachment | null;
  signedUrl: string | null;
  onClose: () => void;
}

export function AttachmentPreviewModal({
  attachment,
  signedUrl,
  onClose,
}: AttachmentPreviewModalProps) {
  if (!attachment || !signedUrl) return null;

  const isImage =
    attachment.fileType === 'image/jpeg' || attachment.fileType === 'image/png';
  const isPdf = attachment.fileType === 'application/pdf';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${attachment.fileName}`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E5EAE6] px-5 py-4">
          <div className="min-w-0 pr-4">
            <h3 className="truncate text-sm font-semibold text-[#1F2937]">
              {attachment.fileName}
            </h3>
            <p className="text-xs text-[#6B7280]">
              {formatFileSize(attachment.fileSize)} · Private temporary signed link (120s)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={signedUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={attachment.fileName}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-1.5 text-xs font-medium text-[#1B4332] transition hover:bg-[#E8F1EC]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close attachment preview"
              className="rounded-lg p-1.5 text-[#6B7280] transition hover:bg-[#F2F7F4] hover:text-[#1F2937]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center overflow-auto bg-[#F8FAF8] p-4">
          {isImage ? (
            <img
              src={signedUrl}
              alt={attachment.fileName}
              className="max-h-[70vh] w-auto rounded-lg object-contain shadow-sm"
            />
          ) : isPdf ? (
            <div className="w-full space-y-3">
              <iframe
                src={signedUrl}
                title={attachment.fileName}
                className="h-[68vh] w-full rounded-lg border border-[#E5EAE6] bg-white"
              />
              <div className="flex items-center justify-center">
                <a
                  href={signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B4332] hover:underline"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Open PDF in new tab
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center">
              <FileText className="mx-auto mb-3 h-10 w-10 text-[#52796F]" />
              <p className="text-sm text-[#6B7280]">Preview unavailable for this file type.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
