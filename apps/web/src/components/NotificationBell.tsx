'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { notificationKeys } from '@/lib/notification-keys';
import { pollInterval } from '@/lib/poll';
import { BellIcon } from './icons';

/**
 * 헤더 종: 보고 있는 동안 2분마다, 탭으로 돌아올 때 안 읽은 수를 다시 센다.
 * 10분 동안 입력이 없으면 멈춘다 (탭을 켜둔 채 자리를 비워도 DB가 잠들 수 있게).
 */
export function NotificationBell() {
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
  }, [refetch]);
  if (!me) return null;
  const count = q.data?.count ?? 0;
  return (
    <Link
      href="/notifications"
      aria-label={count > 0 ? `알림 ${count}개 안 읽음` : '알림'}
      className="relative flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-ink"
    >
      <BellIcon width={19} height={19} />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-1 min-w-[18px] rounded-full bg-accent px-1 text-center text-[10px] leading-[18px] font-bold text-on-accent ring-2 ring-paper">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}
