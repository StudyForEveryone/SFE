'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { notificationKeys } from '@/lib/notification-keys';
import { BellIcon } from './icons';

/** 헤더 종: 보고 있는 동안 1분마다, 탭으로 돌아올 때 안 읽은 수를 다시 센다. */
export function NotificationBell() {
  const { me } = useAuth();
  const q = useQuery({
    queryKey: notificationKeys.unread(me?.id ?? 'anon'),
    queryFn: () => api.getUnreadNotificationCount(),
    enabled: !!me,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
  });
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
