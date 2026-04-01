import { Progress } from '@/components/ui/progress';
import type { ScanJob } from '@/types/email';

interface ScanProgressBarProps {
  job: ScanJob;
  accurateTotal?: number;
}

export function ScanProgressBar({ job, accurateTotal }: ScanProgressBarProps) {
  const total = Math.max(accurateTotal ?? 0, job.total_estimate ?? 0, job.scanned_count);

  const percent =
    total > 0
      ? Math.min(Math.round((job.scanned_count / total) * 100), 99)
      : job.status === 'completed'
      ? 100
      : undefined;

  const isIndeterminate = percent === undefined;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-600">
          {job.status === 'completed'
            ? `Scanned ${job.scanned_count.toLocaleString()} emails`
            : job.status === 'failed'
            ? 'Scan failed'
            : `Scanning… ${job.scanned_count.toLocaleString()} emails${total > 0 ? ` of ~${total.toLocaleString()}` : ''}`}
        </span>
        {percent !== undefined && (
          <span className="font-medium text-gray-700">{percent}%</span>
        )}
      </div>
      <Progress
        value={percent ?? 40}
        className={isIndeterminate ? 'animate-pulse' : ''}
      />
    </div>
  );
}
