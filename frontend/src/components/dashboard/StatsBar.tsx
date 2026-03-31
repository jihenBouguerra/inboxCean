import { useStats } from '@/hooks/useStats';

interface StatCardProps {
  label: string;
  value: number | null;
  loading: boolean;
  accent?: string;
}

function StatCard({ label, value, loading, accent = 'text-gray-900' }: StatCardProps) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-gray-100 bg-white px-5 py-4 shadow-sm">
      <span className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</span>
      {loading ? (
        <div className="h-7 w-16 animate-pulse rounded bg-gray-100" />
      ) : (
        <span className={`text-2xl font-bold ${accent}`}>
          {value === null ? '—' : value.toLocaleString()}
        </span>
      )}
    </div>
  );
}

export function StatsBar() {
  const { data: stats, isLoading } = useStats();

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <StatCard
        label="Total inbox"
        value={stats?.totalMessages ?? null}
        loading={isLoading}
      />
      <StatCard
        label="Unread"
        value={stats?.unreadMessages ?? null}
        loading={isLoading}
        accent="text-blue-600"
      />
      <StatCard
        label="Scanned"
        value={stats?.scannedCount ?? null}
        loading={isLoading}
      />
      <StatCard
        label="Senders"
        value={stats?.senderCount ?? null}
        loading={isLoading}
      />
      <StatCard
        label="Subscriptions"
        value={stats?.subscriptionCount ?? null}
        loading={isLoading}
        accent="text-orange-500"
      />
    </div>
  );
}
