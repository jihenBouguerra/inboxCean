import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { deleteSenders, archiveSenders, markReadSenders, unsubscribeFromSender, unsubscribeAllSenders } from '@/api/actions';
import { useSelectionStore } from '@/store/selectionStore';

export function useBulkActions() {
  const queryClient = useQueryClient();
  const clearSelection = useSelectionStore((s) => s.clearSelection);

  const onSuccess = (verb: string) => {
    queryClient.invalidateQueries({ queryKey: ['senders'] });
    queryClient.refetchQueries({ queryKey: ['stats'] });
    clearSelection();
    toast.success(`${verb} successfully`);
  };

  const onError = (verb: string) => {
    toast.error(`Failed to ${verb.toLowerCase()}. Please try again.`);
  };

  const deleteMutation = useMutation({
    mutationFn: deleteSenders,
    onSuccess: () => onSuccess('Deleted'),
    onError: () => onError('Delete'),
  });

  const archiveMutation = useMutation({
    mutationFn: archiveSenders,
    onSuccess: () => onSuccess('Archived'),
    onError: () => onError('Archive'),
  });

  const markReadMutation = useMutation({
    mutationFn: markReadSenders,
    onSuccess: () => onSuccess('Marked as read'),
    onError: () => onError('Mark as read'),
  });

  const unsubscribeMutation = useMutation({
    mutationFn: (email: string) => unsubscribeFromSender(email),
    onSuccess: (data) => {
      if (data.success && data.url) {
        const protocol = (() => { try { return new URL(data.url).protocol; } catch { return ''; } })();
        if (!['https:', 'http:', 'mailto:'].includes(protocol)) {
          toast.error('Unsubscribe URL is not safe to open');
          return;
        }
        if (protocol === 'mailto:') {
          window.location.href = data.url;
          toast.success('Opening mail client to unsubscribe');
        } else {
          window.open(data.url, '_blank', 'noopener,noreferrer');
          toast.success('Unsubscribe page opened in new tab');
        }
      } else if (data.success) {
        toast.success(data.message ?? 'Unsubscribed');
      } else {
        toast.warning(data.message ?? 'Unsubscribe failed');
      }
    },
    onError: () => onError('Unsubscribe'),
  });

  const unsubscribeAllMutation = useMutation({
    mutationFn: (emails: string[]) => unsubscribeAllSenders(emails),
    onSuccess: (data) => {
      const ok = data.results.filter((r) => r.status === 'ok').length;
      const skipped = data.results.filter((r) => r.status === 'skipped').length;
      const failed = data.results.filter((r) => r.status === 'failed').length;
      const parts: string[] = [];
      if (ok > 0) parts.push(`${ok} unsubscribed`);
      if (skipped > 0) parts.push(`${skipped} skipped`);
      if (failed > 0) parts.push(`${failed} failed`);
      toast.success(parts.join(', ') || 'Done');
    },
    onError: () => onError('Unsubscribe all'),
  });

  return {
    deleteSenders: deleteMutation.mutate,
    archiveSenders: archiveMutation.mutate,
    markReadSenders: markReadMutation.mutate,
    unsubscribeFromSender: unsubscribeMutation.mutate,
    unsubscribeAllSenders: unsubscribeAllMutation.mutate,
    isDeleting: deleteMutation.isPending,
    isArchiving: archiveMutation.isPending,
    isMarkingRead: markReadMutation.isPending,
    isUnsubscribing: unsubscribeMutation.isPending,
    isUnsubscribingAll: unsubscribeAllMutation.isPending,
    isLoading:
      deleteMutation.isPending ||
      archiveMutation.isPending ||
      markReadMutation.isPending ||
      unsubscribeMutation.isPending ||
      unsubscribeAllMutation.isPending,
  };
}
