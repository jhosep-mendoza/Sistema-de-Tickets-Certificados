import { useState, useCallback, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { certificatesApi } from '../api/certificates.api';
import type { SentLog, EventoConAsistentes } from '../types/certificate.types';

export type SendStatus = 'idle' | 'sending' | 'success' | 'error' | 'limit_reached';

interface SendProgress {
  sent: number;
  total: number;
  percentage: number;
  estimatedMinutes: number;
}

export function useCertificateSender() {
  const queryClient = useQueryClient();
  const [sendStatus, setSendStatus] = useState<SendStatus>('idle');
  const [sendError, setSendError] = useState<string | null>(null);
  const [progress, setProgress] = useState<SendProgress>({ sent: 0, total: 0, percentage: 0, estimatedMinutes: 0 });
  const [selectedEventoId, setSelectedEventoId] = useState<string>('');
  const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevLogCount = useRef<number>(0);

  // ─── Eventos ────────────────────────────────────────────────────────────────
  const {
    data: eventos = [],
    isLoading: loadingEventos,
  } = useQuery({
    queryKey: ['certificates', 'eventos'],
    queryFn: () => certificatesApi.getEventos(),
  });

  // ─── Attendees filtrados por evento ─────────────────────────────────────────
  const {
    data: attendeesData,
    isLoading: loadingAttendees,
    refetch: refetchAttendees,
  } = useQuery({
    queryKey: ['certificates', 'attendees', selectedEventoId],
    queryFn: () => certificatesApi.getAttendees(selectedEventoId || undefined),
    enabled: !!selectedEventoId,
    refetchInterval: sendStatus === 'sending' ? 15000 : false,
  });

  // ─── Templates ──────────────────────────────────────────────────────────────
  const {
    data: templates,
    isLoading: loadingTemplates,
  } = useQuery({
    queryKey: ['certificates', 'templates'],
    queryFn: () => certificatesApi.getTemplates(),
  });

  // ─── Logs ───────────────────────────────────────────────────────────────────
  const {
    data: logsData,
    refetch: refetchLogs,
  } = useQuery({
    queryKey: ['certificates', 'logs'],
    queryFn: () => certificatesApi.getLogs(),
    refetchInterval: sendStatus === 'sending' ? 12000 : false,
  });

  // ─── Send mutation ──────────────────────────────────────────────────────────
  const sendMutation = useMutation({
    mutationFn: ({ templateId, batchSize }: { templateId: string; batchSize?: number }) =>
      certificatesApi.sendCertificates({ templateId, batchSize }),
    onSuccess: (data) => {
      if (data.success) {
        setSendStatus('sending');
        setSendError(null);
        startPolling();
      }
    },
    onError: (error: any) => {
      const msg = error?.response?.data?.message ?? 'Error al iniciar el envío';
      if (error?.response?.status === 429) {
        setSendStatus('limit_reached');
      } else {
        setSendStatus('error');
      }
      setSendError(msg);
    },
  });

  // ─── Polling ────────────────────────────────────────────────────────────────
  const startPolling = useCallback(() => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(async () => {
      const logsRes = await certificatesApi.getLogs();
      const todayLogs = logsRes.data.filter((l: SentLog) => {
        const today = new Date();
        const logDate = new Date(l.sentAt);
        return (
          logDate.getDate() === today.getDate() &&
          logDate.getMonth() === today.getMonth() &&
          logDate.getFullYear() === today.getFullYear()
        );
      });

      const currentCount = todayLogs.length;
      const total = logsRes.meta.todaySent + (attendeesData?.meta.pending ?? 0);

      setProgress({
        sent: currentCount,
        total,
        percentage: total > 0 ? Math.round((currentCount / total) * 100) : 0,
        estimatedMinutes: Math.ceil(((total - currentCount) * 10) / 60),
      });

      queryClient.setQueryData(['certificates', 'logs'], logsRes);

      if (currentCount > 0 && currentCount === prevLogCount.current) {
        stopPolling();
        setSendStatus('success');
        refetchAttendees();
      }
      prevLogCount.current = currentCount;
    }, 12000);
  }, [attendeesData, queryClient, refetchAttendees]);

  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const initiateSend = useCallback(
    (templateId: string, batchSize?: number) => {
      setSendStatus('idle');
      setSendError(null);
      prevLogCount.current = logsData?.meta.todaySent ?? 0;
      sendMutation.mutate({ templateId, batchSize });
    },
    [sendMutation, logsData]
  );

  const resetStatus = useCallback(() => {
    setSendStatus('idle');
    setSendError(null);
    stopPolling();
  }, [stopPolling]);

  return {
    // Eventos
    eventos,
    loadingEventos,
    selectedEventoId,
    setSelectedEventoId,
    // Attendees
    attendeesData,
    loadingAttendees,
    refetchAttendees,
    // Templates
    templates: templates ?? [],
    loadingTemplates,
    // Logs
    logsData,
    refetchLogs,
    // Send
    sendStatus,
    sendError,
    progress,
    isSending: sendMutation.isPending,
    initiateSend,
    resetStatus,
  };
}