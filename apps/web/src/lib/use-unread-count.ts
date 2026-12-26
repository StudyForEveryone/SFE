'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { api } from './api';
import { useAuth } from './auth';
import { notificationKeys } from './notification-keys';
import { pollInterval } from './poll';

/**
 * 안 읽은 알림 수: 보고 있는 동안 2분마다, 탭으로 돌아올 때 다시 센다.
 * 10분 동안 입력이 없으면 멈춘다 (탭을 켜둔 채 자리를 비워도 DB가 잠들 수 있게).
 * 헤더 종과 왼쪽 메뉴가 같은 쿼리를 나눠 쓴다.
 */
export function useUnreadCount(): number {
  const { me } = useAuth();
  const lastActive = useRef(0);
  const q = useQuery({
    queryKey: notificationKeys.unread(me?.id ?? 'anon'),
    queryFn: () => api.getUnreadNotificationCount(),
    enabled: !!me,
    refetchInterval: () => pollInterval(lastActive.current || Date.now()),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
  const { refetch } = q;
  useEffect(() => {
    if (!me) return;
    lastActive.current = Date.now();
    const onActivity = () => {
      const wasIdle = pollInterval(lastActive.current) === false;
      lastActive.current = Date.now();
      // 멈춰 있었다면 바로 한 번 확인하고 다시 주기를 시작한다.
      if (wasIdle) void refetch();
    };
    const events = ['pointerdown', 'keydown', 'scroll', 'mousemove'] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    return () => events.forEach((e) => window.removeEventListener(e, onActivity));
  }, [me, refetch]);
  return me ? (q.data?.count ?? 0) : 0;
}

export const unreadLabel = (count: number) => (count > 0 ? `알림 ${count}개 안 읽음` : '알림');
export const unreadBadge = (count: number) => (count > 99 ? '99+' : String(count));
