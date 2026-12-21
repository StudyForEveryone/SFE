'use client';

import type { Page, PostDto } from '@sfe/shared';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { postKeys } from '@/lib/post-cache';
import { Feed } from './Feed';

export function HomeFeed({ initialPage }: { initialPage?: Page<PostDto> }) {
  const { me, ready } = useAuth();
  // 로그인 사용자는 "내가 눌렀는지"가 담긴 피드를 따로 받는다.
  const viewer = me?.id ?? 'anon';
  return (
    <Feed
      queryKey={postKeys.feed(viewer)}
      fetchPage={(cursor) => api.getFeed({ cursor })}
      initialPage={viewer === 'anon' ? initialPage : undefined}
      enabled={ready || !!initialPage}
    />
  );
}
