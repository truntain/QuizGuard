'use client';

import { useEffect, useRef, useState } from 'react';
import { examService } from '@/services/exam.service';

interface UseServerTimerOptions {
  deadlineIso: string | null;
  initialServerNowIso: string | null;
  enabled: boolean;
  onExpire?: () => void;
}

export function formatRemainingTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Đồng hồ đếm ngược đồng bộ theo giờ server (FR-TK-03, R8):
 * - Tính serverOffset = serverNow - Date.now()
 * - Đồng bộ lại với GET /api/time mỗi 60 giây
 * - Tự gọi onExpire đúng 1 lần khi về 0
 */
export function useServerTimer({
  deadlineIso,
  initialServerNowIso,
  enabled,
  onExpire,
}: UseServerTimerOptions) {
  const offsetRef = useRef<number>(0);
  const expiredFiredRef = useRef<boolean>(false);
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const [remainingMs, setRemainingMs] = useState<number>(() => {
    if (!deadlineIso) return 0;
    const serverNow = initialServerNowIso
      ? new Date(initialServerNowIso).getTime()
      : Date.now();
    return Math.max(0, new Date(deadlineIso).getTime() - serverNow);
  });

  useEffect(() => {
    if (!initialServerNowIso) return;
    offsetRef.current = new Date(initialServerNowIso).getTime() - Date.now();
  }, [initialServerNowIso]);

  useEffect(() => {
    if (!enabled || !deadlineIso) return;

    const deadlineMs = new Date(deadlineIso).getTime();
    expiredFiredRef.current = false;

    const tick = () => {
      const serverNow = Date.now() + offsetRef.current;
      const left = Math.max(0, deadlineMs - serverNow);
      setRemainingMs(left);

      if (left === 0 && !expiredFiredRef.current) {
        expiredFiredRef.current = true;
        onExpireRef.current?.();
      }
    };

    tick();
    const tickInterval = window.setInterval(tick, 500);

    // Đồng bộ lại lệch đồng hồ mỗi 60 giây (R8)
    const syncInterval = window.setInterval(async () => {
      try {
        const t0 = Date.now();
        const serverNowIso = await examService.getServerTime();
        const rttHalf = Math.round((Date.now() - t0) / 2);
        offsetRef.current =
          new Date(serverNowIso).getTime() + rttHalf - Date.now();
      } catch {
        // Bỏ qua nếu tạm mất mạng
      }
    }, 60_000);

    return () => {
      window.clearInterval(tickInterval);
      window.clearInterval(syncInterval);
    };
  }, [deadlineIso, enabled]);

  return {
    remainingMs,
    formattedTime: formatRemainingTime(remainingMs),
    isWarning: remainingMs > 0 && remainingMs <= 5 * 60 * 1000,
    isCritical: remainingMs > 0 && remainingMs <= 60 * 1000,
  };
}
