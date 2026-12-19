import type { Page, PostDto } from '@sfe/shared';
import type { InfiniteData, QueryClient } from '@tanstack/react-query';

type Cached = PostDto | InfiniteData<Page<PostDto>> | undefined;

const isInfinite = (d: unknown): d is InfiniteData<Page<PostDto>> =>
  !!d && typeof d === 'object' && 'pages' in d && Array.isArray((d as { pages: unknown }).pages);

const isPost = (d: unknown): d is PostDto => !!d && typeof d === 'object' && 'id' in d && 'body' in d;

/** 캐시에 있는 모든 피드/상세에서 해당 글을 고친다 (fn이 null을 반환하면 목록에서 뺀다). */
export function updatePostEverywhere(qc: QueryClient, id: string, fn: (p: PostDto) => PostDto | null): void {
  for (const query of qc.getQueryCache().findAll({ queryKey: ['posts'] })) {
    qc.setQueryData<Cached>(query.queryKey, (data) => {
      if (isInfinite(data)) {
        return {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            items: page.items.flatMap((p) => {
              if (p.id !== id) return [p];
              const next = fn(p);
              return next ? [next] : [];
            }),
          })),
        };
      }
      if (isPost(data) && data.id === id) return fn(data) ?? data;
      return data;
    });
  }
}

/** 모든 글 관련 쿼리 키는 'posts'로 시작한다. */
export const postKeys = {
  feed: (category: string, viewer: string) => ['posts', 'feed', category, viewer] as const,
  detail: (id: string, viewer: string) => ['posts', 'detail', id, viewer] as const,
  user: (handle: string, viewer: string) => ['posts', 'user', handle, viewer] as const,
  bookmarks: (viewer: string) => ['posts', 'bookmarks', viewer] as const,
};
