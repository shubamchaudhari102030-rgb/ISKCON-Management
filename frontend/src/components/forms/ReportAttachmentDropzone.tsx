import { useRef } from 'react';
import { FileText, Image as ImageIcon, Paperclip, Trash2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { MAX_ATTACHMENTS_PER_REPORT } from '@/utils/constants';
import { formatFileSize } from '@/utils/format';
import { validateAttachments } from '@/utils/validation';

interface ReportAttachmentDropzoneProps {
  files: File[];
  onChange: (nextFiles: File[]) => void;
  disabled?: boolean;
}

export function ReportAttachmentDropzone({
  files,
  onChange,
  disabled = false,
}: ReportAttachmentDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFilesSelected = (selected: FileList | null) => {
    if (!selected || selected.length === 0) return;
    const incoming = Array.from(selected);
    const { valid, errors } = validateAttachments(incoming, files.length);

    for (const err of errors) {
      toast.error(err);
    }

    if (valid.length > 0) {
      onChange([...files, ...valid]);
    }

    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const removeFile = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  const atLimit = files.length >= MAX_ATTACHMENTS_PER_REPORT;

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (!disabled && !atLimit) {
            handleFilesSelected(e.dataTransfer.files);
          }
        }}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
          atLimit || disabled
            ? 'cursor-not-allowed border-[#E5EAE6] bg-[#F8FAF8] opacity-65'
            : 'cursor-pointer border-[#D3E2DD] bg-[#F8FAF8] hover:border-[#1B4332] hover:bg-[#F2F7F4]'
        }`}
        onClick={() => {
          if (!disabled && !atLimit) {
            inputRef.current?.click();
          }
        }}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          disabled={disabled || atLimit}
          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
          onChange={(e) => handleFilesSelected(e.target.files)}
          className="hidden"
          aria-label="Upload supporting attachments"
        />
        <UploadCloud className="h-7 w-7 text-[#52796F]" aria-hidden="true" />
        <p className="mt-2 text-sm font-medium text-[#1F2937]">
          {atLimit
            ? `Maximum ${MAX_ATTACHMENTS_PER_REPORT} files attached`
            : 'Click to upload or drag & drop supporting files'}
        </p>
        <p className="mt-1 text-xs text-[#6B7280]">
          JPG, JPEG, PNG, or PDF · Up to 5 MB per file · Max {MAX_ATTACHMENTS_PER_REPORT} attachments
        </p>
      </div>

      {files.length > 0 ? (
        <ul className="space-y-2" aria-label="Selected attachments">
          {files.map((file, index) => {
            const isPdf = file.type === 'application/pdf';
            return (
              <li
                key={`${file.name}-${file.size}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E5EAE6] bg-white px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F2F7F4] text-[#1B4332]">
                    {isPdf ? (
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ImageIcon className="h-4 w-4" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[#1F2937]">
                      {file.name}
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => removeFile(index)}
                  aria-label={`Remove ${file.name}`}
                  className="rounded-lg p-1.5 text-[#6B7280] transition hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="flex items-center gap-1.5 text-xs text-[#6B7280]">
          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
          Optional: Attachments are stored privately and accessible only to you and admins.
        </p>
      )}
    </div>
  );
}
