import { ScanSearch, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface StartScanButtonProps {
  onStart: () => void;
  isLoading: boolean;
}

export function StartScanButton({ onStart, isLoading }: StartScanButtonProps) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50">
        <ScanSearch className="h-8 w-8 text-blue-600" />
      </div>
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Scan your inbox</h2>
        <p className="mt-1.5 max-w-sm text-sm text-gray-500">
          We'll scan your inbox in batches, group emails by sender, and detect subscriptions — all without reading your message content.
        </p>
      </div>
      <Button
        onClick={onStart}
        disabled={isLoading}
        size="lg"
        className="mt-2 gap-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Starting scan…
          </>
        ) : (
          <>
            <ScanSearch className="h-4 w-4" />
            Start scanning
          </>
        )}
      </Button>
    </div>
  );
}
