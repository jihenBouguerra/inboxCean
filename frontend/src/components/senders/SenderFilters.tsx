import { useEffect, useRef, useState } from 'react';
import { Search, Mail } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface SenderFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  subscriptionsOnly: boolean;
  onSubscriptionsOnlyChange: (value: boolean) => void;
  totalCount: number;
  filteredCount: number;
}

export function SenderFilters({
  search,
  onSearchChange,
  subscriptionsOnly,
  onSubscriptionsOnlyChange,
  totalCount,
  filteredCount,
}: SenderFiltersProps) {
  const [localSearch, setLocalSearch] = useState(search);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onSearchChange(localSearch), 300);
    return () => clearTimeout(debounceRef.current);
  }, [localSearch, onSearchChange]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-[240px] flex-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder="Search senders…"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          className="pl-9 text-sm"
        />
      </div>

      <Button
        variant={subscriptionsOnly ? 'default' : 'outline'}
        size="sm"
        onClick={() => onSubscriptionsOnlyChange(!subscriptionsOnly)}
        className="gap-2"
      >
        <Mail className="h-3.5 w-3.5" />
        Subscriptions only
      </Button>

      <span className="text-sm text-gray-400">
        {filteredCount !== totalCount
          ? `${filteredCount} of ${totalCount} senders`
          : `${totalCount} senders`}
      </span>
    </div>
  );
}
