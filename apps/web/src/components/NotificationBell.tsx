'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { unreadBadge, unreadLabel, useUnreadCount } from '@/lib/use-unread-count';
import { BellIcon } from './icons';

/** 모바일 헤더의 종. 넓은 화면에서는 왼쪽 메뉴의 알림이 대신한다. */
export function NotificationBell() {
  const { me } = useAuth();
  const count = useUnreadCount();
  if (!me) return null;
  return (
    <Link
      href="/notifications"
      aria-label={unreadLabel(count)}
      className="relative flex h-8 w-8 items-center justify-center rounded-full text-muted transition hover:bg-surface hover:text-ink"
    >
      <BellIcon width={19} height={19} />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-1 min-w-[18px] rounded-full bg-accent px-1 text-center text-[10px] leading-[18px] font-bold text-on-accent ring-2 ring-paper">
          {unreadBadge(count)}
        </span>
      )}
    </Link>
  );
}
