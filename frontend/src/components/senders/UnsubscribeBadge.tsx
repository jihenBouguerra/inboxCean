import { Badge } from '@/components/ui/badge';
import { Mail } from 'lucide-react';

export function UnsubscribeBadge() {
  return (
    <Badge variant="teal" className="gap-1 text-[11px]">
      <Mail className="h-3 w-3" />
      Subscription
    </Badge>
  );
}
