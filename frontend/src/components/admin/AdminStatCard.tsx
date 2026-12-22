import type { LucideIcon } from 'lucide-react';

interface AdminStatCardProps {
  label: string;
  value: number | string;
  helper?: string;
  icon: LucideIcon;
  tone?: 'forest' | 'sage' | 'gold' | 'success' | 'danger';
}

const TONE_MAP = {
  forest: 'bg-[#E8F1EC] text-[#1B4332]',
  sage: 'bg-[#EBF2F0] text-[#52796F]',
  gold: 'bg-[#FAF3DC] text-[#B89322]',
  success: 'bg-[#F0FDF4] text-[#16A34A]',
  danger: 'bg-[#FEF2F2] text-[#DC2626]',
};

export function AdminStatCard({
  label,
  value,
  helper,
  icon: Icon,
  tone = 'forest',
}: AdminStatCardProps) {
  return (
    <div className="card-elevated p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-[#1F2937]">{value}</p>
          {helper ? <p className="mt-1 text-xs text-[#6B7280]">{helper}</p> : null}
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${TONE_MAP[tone]}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
