import { useState, useMemo, useCallback } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Loader2, ScanLine } from 'lucide-react';
import { SenderRow } from './SenderRow';
import { SenderFilters } from './SenderFilters';
import { BulkActionBar } from './BulkActionBar';
import { SenderEmailDrawer } from './SenderEmailDrawer';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { useSenders } from '@/hooks/useSenders';
import { useStats } from '@/hooks/useStats';
import { useSelectionStore } from '@/store/selectionStore';
import type { SenderGroup } from '@/types/email';

type SortField = 'count' | 'senderEmail' | 'latestDate';
type SortOrder = 'asc' | 'desc';

function SortIcon({ field, sortField, sortOrder }: { field: SortField; sortField: SortField; sortOrder: SortOrder }) {
  if (field !== sortField) return <ArrowUpDown className="ml-1 h-3.5 w-3.5 text-gray-300" />;
  return sortOrder === 'asc'
    ? <ArrowUp className="ml-1 h-3.5 w-3.5 text-blue-500" />
    : <ArrowDown className="ml-1 h-3.5 w-3.5 text-blue-500" />;
}

interface SenderTableProps {
  onScanMore?: () => void;
  isScanningMore?: boolean;
}

export function SenderTable({ onScanMore, isScanningMore }: SenderTableProps) {
  const [sortField, setSortField] = useState<SortField>('count');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [search, setSearch] = useState('');
  const [subscriptionsOnly, setSubscriptionsOnly] = useState(false);
  const [drawerSender, setDrawerSender] = useState<{ email: string; name: string | null } | null>(null);

  const { data: senders, isLoading } = useSenders({
    sort: sortField,
    order: sortOrder,
    filter: subscriptionsOnly ? 'subscriptions' : undefined,
  });

  const { data: stats } = useStats();
  const canScanMore = !!(stats?.hasMorePages);

  const selectedSenders = useSelectionStore((s) => s.selectedSenders);
  const selectAll = useSelectionStore((s) => s.selectAll);
  const clearSelection = useSelectionStore((s) => s.clearSelection);

  const filtered = useMemo(() => {
    if (!senders) return [];
    if (!search.trim()) return senders;
    const q = search.toLowerCase();
    return senders.filter(
      (s) =>
        s.senderEmail.toLowerCase().includes(q) ||
        (s.senderName?.toLowerCase().includes(q) ?? false)
    );
  }, [senders, search]);

  const handleSort = useCallback(
    (field: SortField) => {
      if (field === sortField) {
        setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortField(field);
        setSortOrder('desc');
      }
    },
    [sortField]
  );

  const allSelected =
    filtered.length > 0 && filtered.every((s) => selectedSenders.has(s.senderEmail));

  const handleSelectAll = useCallback(() => {
    if (allSelected) clearSelection();
    else selectAll(filtered.map((s) => s.senderEmail));
  }, [allSelected, filtered, selectAll, clearSelection]);

  const thClass =
    'px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-gray-400 cursor-pointer select-none hover:text-gray-600';

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Loading senders…
      </div>
    );
  }

  if (!senders || senders.length === 0) {
    return (
      <div className="py-20 text-center text-sm text-gray-400">
        No emails scanned yet. Start a scan to see your senders.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SenderFilters
        search={search}
        onSearchChange={setSearch}
        subscriptionsOnly={subscriptionsOnly}
        onSubscriptionsOnlyChange={setSubscriptionsOnly}
        totalCount={senders.length}
        filteredCount={filtered.length}
      />

      <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm">
        <table className="w-full">
          <thead className="border-b border-gray-100 bg-gray-50/50">
            <tr>
              <th className="w-10 py-3 pl-4">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={handleSelectAll}
                />
              </th>
              <th className={thClass} onClick={() => handleSort('senderEmail')}>
                <span className="inline-flex items-center">
                  Sender
                  <SortIcon field="senderEmail" sortField={sortField} sortOrder={sortOrder} />
                </span>
              </th>
              <th
                className={`${thClass} text-right`}
                onClick={() => handleSort('count')}
              >
                <span className="inline-flex items-center justify-end">
                  Emails
                  <SortIcon field="count" sortField={sortField} sortOrder={sortOrder} />
                </span>
              </th>
              <th className={thClass} onClick={() => handleSort('latestDate')}>
                <span className="inline-flex items-center">
                  Last email
                  <SortIcon field="latestDate" sortField={sortField} sortOrder={sortOrder} />
                </span>
              </th>
              <th className="py-3 pr-4" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((sender: SenderGroup) => (
              <SenderRow
                key={sender.senderEmail}
                sender={sender}
                onViewEmails={(email) =>
                  setDrawerSender({ email, name: sender.senderName })
                }
              />
            ))}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <div className="py-12 text-center text-sm text-gray-400">
            No senders match your search.
          </div>
        )}
      </div>

      <BulkActionBar />

      {canScanMore && onScanMore && (
        <div className="flex justify-center pt-2 pb-4">
          <Button
            variant="outline"
            className="gap-2 text-sm text-gray-600"
            onClick={onScanMore}
            disabled={isScanningMore}
          >
            {isScanningMore ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ScanLine className="h-4 w-4" />
            )}
            {isScanningMore ? 'Scanning next 1,000…' : 'Scan next 1,000 emails'}
          </Button>
        </div>
      )}

      <SenderEmailDrawer
        senderEmail={drawerSender?.email ?? null}
        senderName={drawerSender?.name ?? null}
        onClose={() => setDrawerSender(null)}
      />
    </div>
  );
}
