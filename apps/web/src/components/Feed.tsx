'use client';

import type { Page, PostDto } from '@sfe/shared';
import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { usePostActions } from '@/lib/use-post-actions';
import { card, cardList } from '@/lib/card';
import { PostCard } from './PostCard';

export interface FeedProps {
  queryKey: QueryKey;
  fetchPage: (cursor?: string) => Promise<Page<PostDto>>;
  initialPage?: Page<PostDto>;
  empty?: ReactNode;
  enabled?: boolean;
  /** 순위(1, 2, 3…)를 붙인다 — 밈 배틀 */
  ranked?: boolean;
  /** 카드 위에 붙일 머리말 — 명예의 전당 */
  itemHeader?: (post: PostDto) => ReactNode;
}

export function Feed({ queryKey, fetchPage, initialPage, empty, enabled = true, ranked = false, itemHeader }: FeedProps) {
  const actions = usePostActions();
  const router = useRouter();
  const q = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    initialData: initialPage ? { pages: [initialPage], pageParams: [undefined] } : undefined,
    enabled,
  });

  const sentinel = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = q;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !hasNextPage) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: '600px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (q.isPending) return <FeedSkeleton />;
  if (q.isError)
    return (
      <div className="p-10 text-center text-sm text-muted">
        불러오지 못했어요.{' '}
        <button className="font-semibold text-ink underline underline-offset-2" onClick={() => q.refetch()}>
          다시 시도
        </button>
      </div>
    );

  const posts = q.data.pages.flatMap((p) => p.items);
  if (posts.length === 0) return <div className="p-10 text-center text-sm text-muted">{empty ?? '아직 글이 없어요.'}</div>;

  return (
    <div className={cardList}>
      {posts.map((post, i) => (
        <div key={post.id}>
          {itemHeader?.(post)}
        <PostCard
          post={post}
          rank={ranked ? i + 1 : undefined}
          authed={actions.authed}
          onRequireLogin={actions.requireLogin}
          onToggleLike={actions.toggleLike}
          onToggleBookmark={actions.toggleBookmark}
          onDelete={actions.canDelete(post) ? (p) => void actions.remove(p).then(() => router.refresh()) : undefined}
        />
        </div>
      ))}
      <div ref={sentinel} />
      {isFetchingNextPage && <FeedSkeleton count={1} nested />}
      {!hasNextPage && posts.length > 5 && (
        <p className="py-8 text-center text-xs text-muted">여기까지 다 봤어요 👀</p>
      )}
    </div>
  );
}

export function FeedSkeleton({ count = 3, nested = false }: { count?: number; nested?: boolean }) {
  return (
    <div aria-busy="true" aria-label="불러오는 중" className={nested ? 'flex flex-col gap-3' : cardList}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`flex animate-pulse gap-3 p-4 ${card}`}>
          <div className="h-10 w-10 rounded-full bg-surface" />
          <div className="flex-1 space-y-2 py-1">
            <div className="h-3 w-1/3 rounded bg-surface" />
            <div className="h-3 w-full rounded bg-surface" />
            <div className="h-3 w-2/3 rounded bg-surface" />
          </div>
        </div>
      ))}
    </div>
  );
}
