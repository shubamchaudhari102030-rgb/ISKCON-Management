import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (nextPage: number) => void;
}

export function Pagination({
  page,
  pageSize,
  totalCount,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  if (totalCount <= pageSize) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalCount, page * pageSize);

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-[#E5EAE6] pt-4 sm:flex-row">
      <p className="text-xs text-[#6B7280]">
        Showing <span className="font-semibold text-[#1F2937]">{start}</span> to{' '}
        <span className="font-semibold text-[#1F2937]">{end}</span> of{' '}
        <span className="font-semibold text-[#1F2937]">{totalCount}</span> reports
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAE6] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2937] transition hover:bg-[#F2F7F4] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>
        <span className="px-2 text-xs font-medium text-[#6B7280]">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAE6] bg-white px-3 py-1.5 text-xs font-medium text-[#1F2937] transition hover:bg-[#F2F7F4] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
