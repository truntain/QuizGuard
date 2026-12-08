'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { examService } from '@/services/exam.service';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error';

const getStorageKey = (attemptId: number) =>
  `quizguard_offline_queue_${attemptId}`;

function readOfflineQueue(attemptId: number): Record<string, number[]> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(getStorageKey(attemptId));
    return raw ? (JSON.parse(raw) as Record<string, number[]>) : {};
  } catch {
    return {};
  }
}

function writeOfflineQueue(
  attemptId: number,
  queue: Record<string, number[]>,
) {
  if (typeof window === 'undefined') return;
  try {
    if (Object.keys(queue).length === 0) {
      window.localStorage.removeItem(getStorageKey(attemptId));
    } else {
      window.localStorage.setItem(
        getStorageKey(attemptId),
        JSON.stringify(queue),
      );
    }
  } catch {
    // Bỏ qua lỗi quota localStorage
  }
}

/**
 * Autosave đáp án có debounce 500ms + hàng đợi offline localStorage (FR-TK-05, FR-TK-07)
 */
export function useAutosave(
  attemptId: number | null,
  initialAnswers: Record<string, number[]>,
) {
  const [localEdits, setLocalEdits] = useState<Record<string, number[]>>({});
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const timersRef = useRef<Map<number, number>>(new Map());
  const pendingRef = useRef<Record<string, number[]>>({});

  const offlineSnapshot = useMemo(
    () => (attemptId ? readOfflineQueue(attemptId) : {}),
    [attemptId],
  );

  const answers = useMemo(
    () => ({
      ...initialAnswers,
      ...offlineSnapshot,
      ...localEdits,
    }),
    [initialAnswers, offlineSnapshot, localEdits],
  );

  const clearQueue = useCallback(() => {
    if (!attemptId) return;
    pendingRef.current = {};
    writeOfflineQueue(attemptId, {});
  }, [attemptId]);

  const flushPending = useCallback(async () => {
    if (!attemptId) return;

    for (const timer of timersRef.current.values()) {
      window.clearTimeout(timer);
    }
    timersRef.current.clear();

    const entries = Object.entries(pendingRef.current);
    if (entries.length === 0) return;

    setSaveStatus('saving');
    try {
      const payload = entries.map(([qId, selectedOptions]) => ({
        questionId: Number(qId),
        selectedOptions,
      }));
      const res = await examService.bulkSaveAnswers(attemptId, payload);
      pendingRef.current = {};
      writeOfflineQueue(attemptId, {});
      setLastSavedAt(res.savedAt);
      setSaveStatus('saved');
    } catch {
      setSaveStatus(navigator.onLine ? 'error' : 'offline');
    }
  }, [attemptId]);

  useEffect(() => {
    if (!attemptId) return;
    pendingRef.current = { ...offlineSnapshot, ...pendingRef.current };

    const handleOnline = () => {
      void flushPending();
    };
    const handleOffline = () => {
      setSaveStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Đẩy bù các đáp án còn kẹt trong localStorage sau khi F5
    let syncTimer: number | undefined;
    if (Object.keys(pendingRef.current).length > 0 && navigator.onLine) {
      syncTimer = window.setTimeout(() => {
        void flushPending();
      }, 0);
    }

    return () => {
      if (syncTimer) window.clearTimeout(syncTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [attemptId, offlineSnapshot, flushPending]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const selectAnswer = useCallback(
    (questionId: number, selectedOptions: number[]) => {
      setLocalEdits((prev) => ({
        ...prev,
        [String(questionId)]: selectedOptions,
      }));

      if (!attemptId) return;

      pendingRef.current = {
        ...pendingRef.current,
        [String(questionId)]: selectedOptions,
      };
      writeOfflineQueue(attemptId, pendingRef.current);

      const existingTimer = timersRef.current.get(questionId);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
      }

      if (!navigator.onLine) {
        setSaveStatus('offline');
        return;
      }

      setSaveStatus('saving');
      const timer = window.setTimeout(async () => {
        timersRef.current.delete(questionId);
        try {
          const res = await examService.saveAnswer(
            attemptId,
            questionId,
            selectedOptions,
          );
          const nextPending = { ...pendingRef.current };
          delete nextPending[String(questionId)];
          pendingRef.current = nextPending;
          writeOfflineQueue(attemptId, nextPending);
          setLastSavedAt(res.savedAt);
          setSaveStatus(
            Object.keys(nextPending).length === 0 ? 'saved' : 'saving',
          );
        } catch {
          setSaveStatus(navigator.onLine ? 'error' : 'offline');
        }
      }, 500);

      timersRef.current.set(questionId, timer);
    },
    [attemptId],
  );

  return {
    answers,
    saveStatus,
    lastSavedAt,
    selectAnswer,
    flushPending,
    clearQueue,
  };
}
