import { useQuery } from '@tanstack/react-query';
import { getSenders } from '@/api/emails';

interface UseSendersOptions {
  sort?: string;
  order?: string;
  filter?: string;
}

export function useSenders(options: UseSendersOptions = {}) {
  return useQuery({
    queryKey: ['senders', options],
    queryFn: () => getSenders(options),
    staleTime: 30_000,
  });
}
