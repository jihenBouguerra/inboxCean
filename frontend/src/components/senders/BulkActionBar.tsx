import { Trash2, Archive, CheckCheck, Mail, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSelectionStore } from '@/store/selectionStore';
import { useBulkActions } from '@/hooks/useBulkActions';

export function BulkActionBar() {
  const selectedSenders = useSelectionStore((s) => s.selectedSenders);
  const clearSelection = useSelectionStore((s) => s.clearSelection);
  const { deleteSenders, archiveSenders, markReadSenders, isLoading } = useBulkActions();

  const count = selectedSenders.size;
  if (count === 0) return null;

  const emails = Array.from(selectedSenders);

  return (
    <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
      <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 shadow-lg shadow-gray-200/60">
        <span className="mr-2 text-sm font-medium text-gray-700">
          {count} sender{count > 1 ? 's' : ''} selected
        </span>

        <Button
          size="sm"
          variant="ghost"
          onClick={() => markReadSenders(emails)}
          disabled={isLoading}
          className="gap-1.5 text-gray-600"
        >
          {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" />}
          Mark read
        </Button>

        <Button
          size="sm"
          variant="ghost"
          onClick={() => archiveSenders(emails)}
          disabled={isLoading}
          className="gap-1.5 text-gray-600"
        >
          <Archive className="h-3.5 w-3.5" />
          Archive
        </Button>

        <Button
          size="sm"
          variant="destructive"
          onClick={() => deleteSenders(emails)}
          disabled={isLoading}
          className="gap-1.5"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>

        <div className="mx-1 h-5 w-px bg-gray-200" />

        <Button
          size="sm"
          variant="ghost"
          onClick={clearSelection}
          disabled={isLoading}
          className="text-gray-400 hover:text-gray-600"
        >
          Clear
        </Button>
      </div>
    </div>
  );
}
