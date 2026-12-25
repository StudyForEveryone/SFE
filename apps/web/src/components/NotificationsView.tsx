'use client';

import type { NotificationDto } from '@sfe/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import { card } from '@/lib/card';
import { formatRelative } from '@/lib/format';
import { notificationKeys } from '@/lib/notification-keys';
import { ChatIcon, HeartIcon } from './icons';

function message(n: NotificationDto): string {
  if (n.type === 'COMMENT') return `${n.actor.displayName}님이 댓글을 남겼어요: ${n.commentExcerpt}`;
  const first = n.actors[0]?.displayName ?? '누군가';
  return n.actorCount > 1
    ? `${first}님 외 ${n.actorCount - 1}명이 회원님 글을 좋아해요`
    : `${first}님이 회원님 글을 좋아해요`;
}

export function NotificationsView({ viewerId }: { viewerId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: notificationKeys.list(viewerId), queryFn: () => api.getNotifications() });

  // 목록을 보여준 뒤 한 번 전부 읽음 처리. 화면의 '새 알림' 점은 이번에 본 것까지 그대로 둔다.
  const marked = useRef(false);
  const hasItems = !!q.data && q.data.items.length > 0;
  useEffect(() => {
    if (!hasItems || marked.current) return;
    marked.current = true;
    void api.markNotificationsRead().then(() => qc.setQueryData(notificationKeys.unread(viewerId), { count: 0 }));
  }, [hasItems, qc, viewerId]);

  return (
    <>
      <h1 className="px-4 pt-4 pb-1 text-lg font-bold">알림</h1>
      <div className="px-3 py-3 sm:px-4">
        {q.isPending ? (
          <p className="p-10 text-center text-sm text-muted">불러오는 중…</p>
        ) : q.isError ? (
          <p className="p-10 text-center text-sm text-muted">
            불러오지 못했어요.{' '}
            <button className="font-semibold text-ink underline underline-offset-2" onClick={() => q.refetch()}>
              다시 시도
            </button>
          </p>
        ) : q.data.items.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted">
            아직 알림이 없어요. 누군가 회원님 글에 좋아요나 댓글을 남기면 여기에 보여요.
          </p>
        ) : (
          <ul className={`divide-y divide-line overflow-hidden ${card}`}>
            {q.data.items.map((n) => (
              <li key={n.id}>
                <Link href={`/posts/${n.post.id}`} className="flex gap-3 px-4 py-3.5 transition hover:bg-surface">
                  <span className="mt-0.5 shrink-0 text-accent">
                    {n.type === 'LIKE' ? <HeartIcon filled width={18} height={18} /> : <ChatIcon width={18} height={18} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block text-[14px] leading-snug break-words ${n.unread ? 'font-semibold' : ''}`}>
                      {message(n)}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-muted">
                      “{n.post.excerpt}” ·{' '}
                      <time dateTime={n.createdAt} suppressHydrationWarning>
                        {formatRelative(n.createdAt)}
                      </time>
                    </span>
                  </span>
                  {n.unread && (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent">
                      <span className="sr-only">새 알림</span>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
