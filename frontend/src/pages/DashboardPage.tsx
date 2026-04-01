import { AppShell } from '@/components/layout/AppShell';
import { Topbar } from '@/components/layout/Topbar';
import { StartScanButton } from '@/components/scan/StartScanButton';
import { ScanStatusCard } from '@/components/scan/ScanStatusCard';
import { SenderTable } from '@/components/senders/SenderTable';
import { StatsBar } from '@/components/dashboard/StatsBar';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { useAuth } from '@/hooks/useAuth';
import { useScan } from '@/hooks/useScan';
import { useSenders } from '@/hooks/useSenders';

export function DashboardPage() {
  const { data: user } = useAuth();
  const { startScan, isStarting, scanMore, isScanningMore, job, isScanning, isCompleted, isFailed } = useScan();
  const { data: senders } = useSenders();

  const hasSenders = senders && senders.length > 0;
  const showTable = hasSenders && !isScanning;
  const showProgress = job && (isScanning || isFailed);
  const showStart = !job && !hasSenders;
  const showRescan = !job && hasSenders;

  return (
    <ErrorBoundary>
    <AppShell>
      <Topbar
        title="Inbox"
        subtitle={
          hasSenders
            ? `${senders.length} senders found`
            : 'Scan your inbox to get started'
        }
      />

      <div className="p-6">
        <div className="mb-6">
          <StatsBar />
        </div>

        {showProgress && job && (
          <div className="mb-6">
            <ScanStatusCard job={job} isScanning={isScanning} />
          </div>
        )}

        {showStart && (
          <StartScanButton onStart={() => startScan()} isLoading={isStarting} />
        )}

        {showRescan && (
          <div className="mb-4 flex justify-end">
            <button
              onClick={() => startScan()}
              disabled={isStarting}
              className="text-sm text-blue-600 hover:text-blue-700 hover:underline disabled:opacity-50"
            >
              Re-scan inbox
            </button>
          </div>
        )}

        {showTable && <SenderTable onScanMore={scanMore} isScanningMore={isScanningMore} />}

        {isCompleted && !hasSenders && (
          <div className="py-16 text-center text-sm text-gray-400">
            No emails found in your inbox.
          </div>
        )}
      </div>
    </AppShell>
    </ErrorBoundary>
  );
}
