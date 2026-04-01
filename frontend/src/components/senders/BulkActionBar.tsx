import { useState } from 'react';
import { Trash2, Archive, CheckCheck, Loader2, MailX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSelectionStore } from '@/store/selectionStore';
import { useBulkActions } from '@/hooks/useBulkActions';
import { useSenders } from '@/hooks/useSenders';

export function BulkActionBar() {
  const selectedSenders = useSelectionStore((s) => s.selectedSenders);
  const clearSelection = useSelectionStore((s) => s.clearSelection);
  const { deleteSenders, archiveSenders, markReadSenders, unsubscribeAllSenders, isDeleting, isArchiving, isMarkingRead, isUnsubscribingAll, isLoading } = useBulkActions();
  const [pendingDelete, setPendingDelete] = useState<string[] | null>(null);
  const { data: allSenders } = useSenders();

  const count = selectedSenders.size;
  if (count === 0) return null;

  const emails = Array.from(selectedSenders);
  const unsubscribableEmails = (allSenders ?? [])
    .filter((s) => selectedSenders.has(s.senderEmail) && s.unsubscribeUrl && !s.unsubscribeUrl.startsWith('mailto:'))
    .map((s) => s.senderEmail);
  const unsubscribableCount = unsubscribableEmails.length;

  return (
    <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
      {pendingDelete && (
        <div className="mb-2 flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 shadow-lg shadow-gray-200/60">
          <span className="text-sm text-gray-700">
            Delete emails from {pendingDelete.length} sender{pendingDelete.length > 1 ? 's' : ''}?
          </span>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => { deleteSenders(pendingDelete); setPendingDelete(null); }}
            className="gap-1.5"
          >
            Confirm Delete
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setPendingDelete(null)}
            className="text-gray-500"
          >
            Cancel
          </Button>
        </div>
      )}

      <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 shadow-lg shadow-gray-200/60">
        <span className="mr-2 text-sm font-medium text-gray-700">
          {count} sender{count > 1 ? 's' : ''} selected
        </span>

        <Button
          size="sm"
          variant="ghost"
          onClick={() => markReadSenders(emails)}
          disabled={isMarkingRead || isLoading}
          className="gap-1.5 text-gray-600"
        >
          {isMarkingRead ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCheck className="h-3.5 w-3.5" />}
          Mark read
        </Button>

        <Button
          size="sm"
          variant="ghost"
          onClick={() => archiveSenders(emails)}
          disabled={isArchiving || isLoading}
          className="gap-1.5 text-gray-600"
        >
          {isArchiving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Archive className="h-3.5 w-3.5" />}
          Archive
        </Button>

        <Button
          size="sm"
          variant="ghost"
          onClick={() => unsubscribeAllSenders(unsubscribableEmails)}
          disabled={unsubscribableCount === 0 || isUnsubscribingAll || isLoading}
          className="gap-1.5 text-gray-600"
        >
          {isUnsubscribingAll ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MailX className="h-3.5 w-3.5" />}
          Unsubscribe All ({unsubscribableCount})
        </Button>

        <Button
          size="sm"
          variant="destructive"
          onClick={() => setPendingDelete(emails)}
          disabled={isDeleting || isLoading}
          className="gap-1.5"
        >
          {isDeleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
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
