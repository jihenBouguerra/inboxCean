import { useQuery } from '@tanstack/react-query';
import { getSenderEmails } from '@/api/emails';

export function useSenderEmails(senderEmail: string | null, page: number) {
  return useQuery({
    queryKey: ['senderEmails', senderEmail, page],
    queryFn: () => getSenderEmails(senderEmail!, page),
    enabled: !!senderEmail,
    staleTime: 30_000,
  });
}
