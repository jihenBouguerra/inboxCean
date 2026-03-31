import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { deleteSenders, archiveSenders, markReadSenders, unsubscribeFromSender } from '@/api/actions';
import { useSelectionStore } from '@/store/selectionStore';

export function useBulkActions() {
  const queryClient = useQueryClient();
  const clearSelection = useSelectionStore((s) => s.clearSelection);

  const onSuccess = (verb: string) => {
    queryClient.invalidateQueries({ queryKey: ['senders'] });
    queryClient.invalidateQueries({ queryKey: ['stats'] });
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
        window.open(data.url, '_blank', 'noopener,noreferrer');
        toast.success('Unsubscribe page opened in new tab');
      } else if (data.success) {
        toast.success(data.message ?? 'Unsubscribed');
      } else {
        toast.warning(data.message ?? 'Unsubscribe failed');
      }
    },
    onError: () => onError('Unsubscribe'),
  });

  return {
    deleteSenders: deleteMutation.mutate,
    archiveSenders: archiveMutation.mutate,
    markReadSenders: markReadMutation.mutate,
    unsubscribeFromSender: unsubscribeMutation.mutate,
    isLoading:
      deleteMutation.isPending ||
      archiveMutation.isPending ||
      markReadMutation.isPending ||
      unsubscribeMutation.isPending,
  };
}
