import type { SuggestionStatus } from '@/types/api';
import { SUGGESTION_STATUS_STYLES } from '@/utils/constants';

interface SuggestionStatusBadgeProps {
  status: SuggestionStatus;
  className?: string;
}

export function SuggestionStatusBadge({
  status,
  className = '',
}: SuggestionStatusBadgeProps) {
  const style = SUGGESTION_STATUS_STYLES[status] ?? SUGGESTION_STATUS_STYLES.Submitted;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${style.badge} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
}
