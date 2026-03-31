import { Trash2, Archive, CheckCheck, MailX, Eye } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { UnsubscribeBadge } from './UnsubscribeBadge';
import { useSelectionStore } from '@/store/selectionStore';
import { useBulkActions } from '@/hooks/useBulkActions';
import { formatDate, formatCount } from '@/lib/utils';
import type { SenderGroup } from '@/types/email';

interface SenderRowProps {
  sender: SenderGroup;
  onViewEmails: (email: string) => void;
}

export function SenderRow({ sender, onViewEmails }: SenderRowProps) {
  const selectedSenders = useSelectionStore((s) => s.selectedSenders);
  const toggleSender = useSelectionStore((s) => s.toggleSender);
  const { deleteSenders, archiveSenders, markReadSenders, unsubscribeFromSender, isLoading } =
    useBulkActions();

  const isSelected = selectedSenders.has(sender.senderEmail);
  const hasUnread = sender.unreadCount > 0;

  return (
    <tr
      className={`group border-b border-gray-50 transition-colors hover:bg-gray-50/70 ${
        isSelected ? 'bg-blue-50/40' : hasUnread ? 'bg-blue-50/20' : ''
      }`}
    >
      <td className="w-10 py-3 pl-4">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => toggleSender(sender.senderEmail)}
        />
      </td>

      <td className="py-3 pr-4">
        <div className="flex min-w-0 items-center gap-2">
          <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
            hasUnread ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
          }`}>
            {(sender.senderName ?? sender.senderEmail)[0].toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className={`truncate text-sm ${hasUnread ? 'font-semibold text-gray-900' : 'font-medium text-gray-600'}`}>
              {sender.senderName ?? sender.senderEmail}
            </p>
            {sender.senderName && (
              <p className="truncate text-xs text-gray-400">{sender.senderEmail}</p>
            )}
          </div>
          {sender.isSubscription && (
            <div className="ml-1 shrink-0">
              <UnsubscribeBadge />
            </div>
          )}
        </div>
      </td>

      <td className="py-3 pr-6 text-right text-sm text-gray-600">
        <div className="flex items-center justify-end gap-2">
          {hasUnread && (
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-semibold text-blue-700">
              {sender.unreadCount} unread
            </span>
          )}
          {formatCount(sender.count)}
        </div>
      </td>

      <td className="py-3 pr-4 text-sm text-gray-400">
        {formatDate(sender.latestDate)}
      </td>

      <td className="py-3 pr-4">
        <div className="flex items-center justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-gray-400 hover:text-blue-500"
            onClick={() => onViewEmails(sender.senderEmail)}
            title="View emails"
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-gray-400 hover:text-gray-600"
            onClick={() => markReadSenders([sender.senderEmail])}
            disabled={isLoading}
            title="Mark as read"
          >
            <CheckCheck className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-gray-400 hover:text-gray-600"
            onClick={() => archiveSenders([sender.senderEmail])}
            disabled={isLoading}
            title="Archive"
          >
            <Archive className="h-3.5 w-3.5" />
          </Button>
          {sender.isSubscription && sender.unsubscribeUrl && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7 text-gray-400 hover:text-teal-600"
              onClick={() => unsubscribeFromSender(sender.senderEmail)}
              disabled={isLoading}
              title="Unsubscribe"
            >
              <MailX className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-gray-400 hover:text-red-500"
            onClick={() => deleteSenders([sender.senderEmail])}
            disabled={isLoading}
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </td>
    </tr>
  );
}
