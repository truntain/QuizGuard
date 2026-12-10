'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import { apiPost } from '@/lib/api';
import { createAuthSocket } from '@/lib/socket';
import type { ProctorConfig } from '@/types/exam';

export type CheatType =
  | 'TAB_HIDDEN'
  | 'WINDOW_BLUR'
  | 'EXIT_FULLSCREEN'
  | 'COPY'
  | 'PASTE'
  | 'CONTEXTMENU'
  | 'BLOCKED_SHORTCUT'
  | 'MULTI_SESSION'
  | 'DISCONNECT';

interface QueuedViolation {
  type: CheatType;
  durationMs?: number;
  questionIndex?: number;
  at: number;
}

interface WarningState {
  open: boolean;
  count: number;
  max: number;
  type: string;
  message: string;
}

interface UseProctorOptions {
  attemptId: number | null;
  proctorConfig: ProctorConfig | null | undefined;
  enabled: boolean;
  answeredCount: number;
  currentIndex: number;
  initialViolationCount?: number;
  initialLocked?: boolean;
  onForceSubmitted?: (reason: string) => void;
  onDeadlineUpdated?: (deadlineIso: string) => void;
}

export function useProctor({
  attemptId,
  proctorConfig,
  enabled,
  answeredCount,
  currentIndex,
  initialViolationCount = 0,
  initialLocked = false,
  onForceSubmitted,
  onDeadlineUpdated,
}: UseProctorOptions) {
  const [socketConnected, setSocketConnected] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : true,
  );
  const [violationCount, setViolationCount] = useState(initialViolationCount);
  const [isLocked, setIsLocked] = useState(initialLocked);
  const [lockReason, setLockReason] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string | null>(null);
  const [warning, setWarning] = useState<WarningState>({
    open: false,
    count: initialViolationCount,
    max: proctorConfig?.maxViolations ?? 3,
    type: '',
    message: '',
  });

  const socketRef = useRef<Socket | null>(null);
  const lastReportRef = useRef<number>(0);
  const hiddenAtRef = useRef<number | null>(null);
  const blurAtRef = useRef<number | null>(null);
  const wasFullscreenRef = useRef<boolean>(false);
  const answeredRef = useRef(answeredCount);
  const currentIndexRef = useRef(currentIndex);
  const onForceSubmittedRef = useRef(onForceSubmitted);
  const onDeadlineUpdatedRef = useRef(onDeadlineUpdated);

  useEffect(() => {
    answeredRef.current = answeredCount;
  }, [answeredCount]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    onForceSubmittedRef.current = onForceSubmitted;
  }, [onForceSubmitted]);

  useEffect(() => {
    onDeadlineUpdatedRef.current = onDeadlineUpdated;
  }, [onDeadlineUpdated]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setViolationCount(initialViolationCount);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialViolationCount]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setIsLocked(initialLocked);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialLocked]);

  const queueKey = attemptId ? `quizguard_proctor_queue_${attemptId}` : null;
  const maxViolations = proctorConfig?.maxViolations ?? 3;

  const enqueueOffline = useCallback(
    (item: QueuedViolation) => {
      if (!queueKey) return;
      try {
        const raw = window.localStorage.getItem(queueKey);
        const list: QueuedViolation[] = raw ? JSON.parse(raw) : [];
        list.push(item);
        window.localStorage.setItem(queueKey, JSON.stringify(list));
      } catch {
        // Bỏ qua lỗi localStorage
      }
    },
    [queueKey],
  );

  const flushOfflineQueue = useCallback(async () => {
    if (!attemptId || !queueKey) return;
    try {
      const raw = window.localStorage.getItem(queueKey);
      if (!raw) return;
      const list: QueuedViolation[] = JSON.parse(raw);
      if (!Array.isArray(list) || list.length === 0) return;

      const res = await apiPost<{
        violationCount: number;
        maxViolations?: number;
        attemptStatus?: string;
      }>(`/attempts/${attemptId}/violations`, { violations: list });

      window.localStorage.removeItem(queueKey);
      const lastItem = list[list.length - 1];
      if (typeof res.violationCount === 'number') {
        setViolationCount(res.violationCount);
        setWarning({
          open: true,
          count: res.violationCount,
          max: res.maxViolations ?? maxViolations,
          type: lastItem?.type ?? '',
          message: `Phát hiện vi phạm (${res.violationCount}/${res.maxViolations ?? maxViolations}).`,
        });
      }
      if (res.attemptStatus === 'locked') {
        setIsLocked(true);
      } else if (res.attemptStatus === 'auto_submitted') {
        onForceSubmittedRef.current?.(
          'Bài thi đã tự động nộp do vượt quá số lần vi phạm cho phép.',
        );
      }
    } catch {
      // Sẽ thử lại ở lần kết nối tiếp theo
    }
  }, [attemptId, maxViolations, queueKey]);

  const reportViolation = useCallback(
    (type: CheatType, durationMs?: number) => {
      if (!attemptId || !enabled) return;
      const now = Date.now();
      // BR-06: Gộp sự kiện trùng trong cửa sổ 1 giây phía client
      if (now - lastReportRef.current < 1000) return;
      lastReportRef.current = now;

      const payload: QueuedViolation = {
        type,
        durationMs,
        questionIndex: currentIndexRef.current,
        at: now,
      };

      const socket = socketRef.current;
      if (socket && socket.connected) {
        socket.emit('proctor:violation', {
          attemptId,
          ...payload,
        });
      } else {
        enqueueOffline(payload);
        void flushOfflineQueue();
      }
    },
    [attemptId, enabled, enqueueOffline, flushOfflineQueue],
  );

  const enterFullscreen = useCallback(async () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      try {
        await document.documentElement.requestFullscreen();
        wasFullscreenRef.current = true;
      } catch {
        // Trình duyệt có thể chặn nếu không phải user gesture
      }
    }
  }, []);

  // Kết nối Socket.IO + lắng nghe sự kiện từ Server + Heartbeat 15s
  useEffect(() => {
    if (!enabled || !attemptId) return;

    const socket = createAuthSocket();
    socketRef.current = socket;

    const handleConnect = () => {
      setSocketConnected(true);
      socket.emit('attempt:join', { attemptId });
      void flushOfflineQueue();
    };

    const handleDisconnect = () => {
      setSocketConnected(false);
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);

    socket.on(
      'proctor:warning',
      (data: { count: number; max: number; type?: string; message: string }) => {
        setViolationCount(data.count);
        setWarning({
          open: true,
          count: data.count,
          max: data.max,
          type: data.type ?? '',
          message: data.message,
        });
      },
    );

    socket.on('attempt:locked', (data: { reason?: string }) => {
      setIsLocked(true);
      setLockReason(data?.reason ?? null);
    });

    socket.on('attempt:unlocked', () => {
      setIsLocked(false);
      setLockReason(null);
    });

    socket.on('attempt:force_submitted', (data: { reason?: string }) => {
      onForceSubmittedRef.current?.(
        data?.reason ?? 'Bài thi đã bị nộp bắt buộc.',
      );
    });

    socket.on('attempt:deadline_updated', (data: { deadline: string }) => {
      if (data?.deadline) {
        onDeadlineUpdatedRef.current?.(data.deadline);
      }
    });

    socket.on('room:announcement', (data: { message?: string }) => {
      if (data?.message) {
        setAnnouncement(data.message);
      }
    });

    socket.on('room:closed', (data: { message?: string }) => {
      onForceSubmittedRef.current?.(
        data?.message ?? 'Phòng thi đã được giảng viên đóng.',
      );
    });

    const heartbeatTimer = window.setInterval(() => {
      if (socket.connected) {
        socket.emit('proctor:heartbeat', {
          attemptId,
          answered: answeredRef.current,
          currentIndex: currentIndexRef.current,
        });
      }
    }, 15_000);

    return () => {
      window.clearInterval(heartbeatTimer);
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [attemptId, enabled, flushOfflineQueue]);

  // Theo dõi sự kiện trình duyệt (tab, blur, fullscreen, copy/paste, phím tắt)
  useEffect(() => {
    if (!enabled || !attemptId || !proctorConfig) return;

    const initialFs = Boolean(document.fullscreenElement);
    if (initialFs) {
      wasFullscreenRef.current = true;
    }
    const syncFsTimer = window.setTimeout(() => {
      setIsFullscreen(initialFs);
    }, 0);

    const handleVisibilityChange = () => {
      if (!proctorConfig.detectTab) return;
      if (document.hidden) {
        hiddenAtRef.current = Date.now();
      } else if (hiddenAtRef.current !== null) {
        const durationMs = Date.now() - hiddenAtRef.current;
        hiddenAtRef.current = null;
        reportViolation('TAB_HIDDEN', durationMs);
      }
    };

    const handleWindowBlur = () => {
      if (!proctorConfig.detectTab) return;
      blurAtRef.current = Date.now();
    };

    const handleWindowFocus = () => {
      if (!proctorConfig.detectTab) return;
      if (blurAtRef.current !== null) {
        const durationMs = Date.now() - blurAtRef.current;
        blurAtRef.current = null;
        if (!document.hidden) {
          reportViolation('WINDOW_BLUR', durationMs);
        }
      }
    };

    const handleFullscreenChange = () => {
      if (!proctorConfig.requireFullscreen) return;
      if (document.fullscreenElement) {
        wasFullscreenRef.current = true;
        setIsFullscreen(true);
      } else {
        setIsFullscreen(false);
        if (wasFullscreenRef.current) {
          reportViolation('EXIT_FULLSCREEN');
        }
      }
    };

    const handleCopy = (e: ClipboardEvent) => {
      if (!proctorConfig.blockCopy) return;
      e.preventDefault();
      reportViolation('COPY');
    };

    const handleCut = (e: ClipboardEvent) => {
      if (!proctorConfig.blockCopy) return;
      e.preventDefault();
      reportViolation('COPY');
    };

    const handlePaste = (e: ClipboardEvent) => {
      if (!proctorConfig.blockCopy) return;
      e.preventDefault();
      reportViolation('PASTE');
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (!proctorConfig.blockCopy) return;
      e.preventDefault();
      reportViolation('CONTEXTMENU');
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!proctorConfig.blockShortcut) return;
      const key = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const isBlocked =
        e.key === 'F12' ||
        (mod && (key === 'c' || key === 'v' || key === 'u')) ||
        (mod && e.shiftKey && (key === 'i' || key === 'j' || key === 'c'));

      if (isBlocked) {
        e.preventDefault();
        reportViolation('BLOCKED_SHORTCUT');
      }
    };

    const handleOnline = () => {
      void flushOfflineQueue();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('cut', handleCut);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearTimeout(syncFsTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('cut', handleCut);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('online', handleOnline);
    };
  }, [
    attemptId,
    enabled,
    flushOfflineQueue,
    proctorConfig,
    reportViolation,
  ]);

  const closeWarning = useCallback(() => {
    setWarning((prev) => ({ ...prev, open: false }));
  }, []);

  const clearAnnouncement = useCallback(() => {
    setAnnouncement(null);
  }, []);

  return {
    socketConnected,
    isFullscreen,
    violationCount,
    isLocked,
    lockReason,
    announcement,
    warning,
    closeWarning,
    clearAnnouncement,
    enterFullscreen,
  };
}

