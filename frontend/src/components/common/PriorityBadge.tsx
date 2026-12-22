import { AlertCircle, ArrowDownCircle, ArrowUpCircle, MinusCircle } from 'lucide-react';
import type { ReportPriority } from '@/types/api';
import { PRIORITY_STYLES } from '@/utils/constants';

interface PriorityBadgeProps {
  priority: ReportPriority;
  className?: string;
}

export function PriorityBadge({ priority, className = '' }: PriorityBadgeProps) {
  const style = PRIORITY_STYLES[priority] ?? PRIORITY_STYLES.Medium;
  const Icon =
    priority === 'Urgent'
      ? AlertCircle
      : priority === 'High'
        ? ArrowUpCircle
        : priority === 'Low'
          ? ArrowDownCircle
          : MinusCircle;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${style.badge} ${className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {priority}
    </span>
  );
}
