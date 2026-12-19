'use client';

import type { Category, Page, PostDto } from '@sfe/shared';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { postKeys } from '@/lib/post-cache';
import { Feed } from './Feed';

export function HomeFeed({ category, initialPage }: { category: Category | null; initialPage?: Page<PostDto> }) {
  const { me, ready } = useAuth();
  // 로그인 사용자는 "내가 눌렀는지"가 담긴 피드를 따로 받는다.
  const viewer = me?.id ?? 'anon';
  return (
    <Feed
      queryKey={postKeys.feed(category ?? 'ALL', viewer)}
      fetchPage={(cursor) => api.getFeed({ category: category ?? undefined, cursor })}
      initialPage={viewer === 'anon' ? initialPage : undefined}
      enabled={ready || !!initialPage}
    />
  );
}
