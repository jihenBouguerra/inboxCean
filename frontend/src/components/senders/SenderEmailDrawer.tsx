import { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useSenderEmails } from '@/hooks/useSenderEmails';
import { formatDate } from '@/lib/utils';

interface SenderEmailDrawerProps {
  senderEmail: string | null;
  senderName: string | null;
  onClose: () => void;
}

export function SenderEmailDrawer({ senderEmail, senderName, onClose }: SenderEmailDrawerProps) {
  const [page, setPage] = useState(1);

  // Reset page when sender changes
  useEffect(() => {
    setPage(1);
  }, [senderEmail]);

  const { data, isLoading } = useSenderEmails(senderEmail, page);

  const isOpen = !!senderEmail;
  const displayName = senderName ?? senderEmail ?? '';

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-black/20 transition-opacity duration-200 ${
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-gray-100 px-5 py-4">
          <div className="min-w-0 pr-4">
            <p className="truncate text-sm font-semibold text-gray-900">{displayName}</p>
            {senderName && (
              <p className="truncate text-xs text-gray-400">{senderEmail}</p>
            )}
            {data && (
              <p className="mt-0.5 text-xs text-gray-400">
                {data.total} email{data.total !== 1 ? 's' : ''} in inbox
              </p>
            )}
          </div>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 shrink-0 text-gray-400 hover:text-gray-600"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <ul className="divide-y divide-gray-50">
              {Array.from({ length: 5 }).map((_, i) => (
                <li key={i} className="flex items-start gap-3 px-5 py-3">
                  <div className="mt-0.5 h-4 w-4 shrink-0 animate-pulse rounded bg-gray-200" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="h-3.5 w-3/4 animate-pulse rounded bg-gray-200" />
                    <div className="h-3 w-1/3 animate-pulse rounded bg-gray-100" />
                  </div>
                </li>
              ))}
            </ul>
          ) : !data || data.emails.length === 0 ? (
            <div className="py-16 text-center text-sm text-gray-400">No emails found.</div>
          ) : (
            <ul className="divide-y divide-gray-50">
              {data.emails.map((email) => (
                <li key={email.message_id} className="flex items-start gap-3 px-5 py-3 hover:bg-gray-50">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-gray-300" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-gray-800">
                      {email.subject ?? '(no subject)'}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-400">{formatDate(email.date_ts)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3">
            <Button
              size="sm"
              variant="ghost"
              className="h-8 gap-1 text-xs text-gray-500"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </Button>
            <span className="text-xs text-gray-400">
              Page {data.page} of {data.totalPages}
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 gap-1 text-xs text-gray-500"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
