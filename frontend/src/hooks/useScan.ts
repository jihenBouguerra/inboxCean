import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { startScan, getScanStatus, scanMore as scanMoreApi } from '@/api/emails';

export function useScan() {
  const [jobId, setJobId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const startMutation = useMutation({
    mutationFn: startScan,
    onSuccess: (data) => setJobId(data.jobId),
  });

  const scanMoreMutation = useMutation({
    mutationFn: scanMoreApi,
    onSuccess: (data) => setJobId(data.jobId),
  });

  const statusQuery = useQuery({
    queryKey: ['scan', 'status', jobId],
    queryFn: () => getScanStatus(jobId!),
    enabled: jobId !== null,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'completed' || status === 'failed') return false;
      return 2000;
    },
  });

  const isCompleted = statusQuery.data?.status === 'completed';
  useEffect(() => {
    if (isCompleted) {
      queryClient.invalidateQueries({ queryKey: ['senders'] });
      queryClient.refetchQueries({ queryKey: ['stats'] });
    }
  }, [isCompleted, queryClient]);

  return {
    jobId,
    startScan: startMutation.mutate,
    isStarting: startMutation.isPending,
    scanMore: scanMoreMutation.mutate,
    isScanningMore: scanMoreMutation.isPending,
    job: statusQuery.data,
    isScanning: statusQuery.data?.status === 'pending' || statusQuery.data?.status === 'running',
    isCompleted,
    isFailed: statusQuery.data?.status === 'failed',
  };
}
