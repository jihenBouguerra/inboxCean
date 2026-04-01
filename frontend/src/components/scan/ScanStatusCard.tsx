import { Loader2, CheckCircle2, XCircle } from 'lucide-react';
import { ScanProgressBar } from './ScanProgressBar';
import { useStats } from '@/hooks/useStats';
import type { ScanJob } from '@/types/email';

interface ScanStatusCardProps {
  job: ScanJob;
  isScanning?: boolean;
}

export function ScanStatusCard({ job, isScanning }: ScanStatusCardProps) {
  const { data: stats } = useStats();

  const completedBatches = stats?.completedBatches ?? 0;
  const batchNumber = completedBatches + (isScanning ? 1 : 0);
  const totalBatches = stats?.totalMessages && stats?.batchSize
    ? Math.ceil(stats.totalMessages / stats.batchSize)
    : null;

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        {job.status === 'completed' ? (
          <CheckCircle2 className="h-5 w-5 text-green-500" />
        ) : job.status === 'failed' ? (
          <XCircle className="h-5 w-5 text-red-500" />
        ) : (
          <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
        )}
        <h3 className="font-medium text-gray-900">
          {job.status === 'completed'
            ? 'Scan complete'
            : job.status === 'failed'
            ? 'Scan failed'
            : 'Scanning your inbox…'}
        </h3>
      </div>

      <ScanProgressBar job={job} accurateTotal={stats?.totalMessages ?? undefined} />

      {totalBatches !== null && (
        <p className="mt-2 text-xs text-gray-400">
          Batch {batchNumber} of ~{totalBatches}
        </p>
      )}

      {job.status === 'failed' && job.error_message && (
        <p className="mt-3 text-sm text-red-600">{job.error_message}</p>
      )}

      {job.status === 'running' && (
        <p className="mt-3 text-xs text-gray-400">
          This may take a minute. Feel free to keep this tab open.
        </p>
      )}
    </div>
  );
}
