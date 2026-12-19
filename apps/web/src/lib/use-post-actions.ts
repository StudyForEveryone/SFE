'use client';

import type { PostDto } from '@sfe/shared';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { api } from './api';
import { useAuth } from './auth';
import { createInFlightGuard } from './in-flight';
import { updatePostEverywhere } from './post-cache';

// 모든 화면이 공유: 같은 글의 같은 동작은 한 번에 하나만 서버로 보낸다.
const inFlight = createInFlightGuard();

/** 좋아요/저장/삭제: 화면을 먼저 바꾸고(낙관적 업데이트), 실패하면 되돌린다. */
export function usePostActions() {
  const qc = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const { me } = useAuth();

  const requireLogin = useCallback(() => {
    router.push(`/login?next=${encodeURIComponent(pathname)}`);
  }, [router, pathname]);

  const toggleLike = useCallback(
    async (post: PostDto) => {
      await inFlight.run(`like:${post.id}`, async () => {
        const liked = !post.likedByMe;
        const apply = (on: boolean) =>
          updatePostEverywhere(qc, post.id, (p) =>
            p.likedByMe === on ? p : { ...p, likedByMe: on, likeCount: p.likeCount + (on ? 1 : -1) },
          );
        apply(liked);
        try {
          await (liked ? api.like(post.id) : api.unlike(post.id));
        } catch {
          apply(!liked);
        }
      });
    },
    [qc],
  );

  const toggleBookmark = useCallback(
    async (post: PostDto) => {
      await inFlight.run(`bookmark:${post.id}`, async () => {
        const on = !post.bookmarkedByMe;
        const apply = (v: boolean) => updatePostEverywhere(qc, post.id, (p) => ({ ...p, bookmarkedByMe: v }));
        apply(on);
        try {
          await (on ? api.bookmark(post.id) : api.unbookmark(post.id));
        } catch {
          apply(!on);
        }
      });
    },
    [qc],
  );

  const remove = useCallback(
    async (post: PostDto) => {
      if (!window.confirm('이 글을 삭제할까요?')) return false;
      await api.deletePost(post.id);
      updatePostEverywhere(qc, post.id, () => null);
      return true;
    },
    [qc],
  );

  const canDelete = useCallback(
    (post: PostDto) => !!me && (me.handle === post.author.handle || me.role === 'ADMIN'),
    [me],
  );

  return { authed: !!me, requireLogin, toggleLike, toggleBookmark, remove, canDelete };
}
