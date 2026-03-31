import { useQuery } from '@tanstack/react-query';
import { getStats } from '@/api/emails';
import { useAuth } from './useAuth';

export function useStats() {
  const { data: user } = useAuth();
  return useQuery({
    queryKey: ['stats'],
    queryFn: getStats,
    enabled: !!user,
    refetchInterval: 60_000,
    staleTime: 30_000,
  });
}
