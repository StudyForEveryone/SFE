'use client';

import type { PostDto } from '@sfe/shared';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { postKeys } from '@/lib/post-cache';
import { usePostActions } from '@/lib/use-post-actions';
import { CommentSection } from './CommentSection';
import { PostCard } from './PostCard';

export function PostDetail({ initialPost }: { initialPost: PostDto }) {
  const { me, ready } = useAuth();
  const router = useRouter();
  const actions = usePostActions();
  const viewer = me?.id ?? 'anon';
  const q = useQuery({
    queryKey: postKeys.detail(initialPost.id, viewer),
    queryFn: () => api.getPost(initialPost.id),
    initialData: viewer === 'anon' ? initialPost : undefined,
    enabled: ready,
  });
  const post = q.data ?? initialPost;

  return (
    <>
      <div className="flex items-center gap-2 border-b border-line px-2 py-2">
        <button onClick={() => router.back()} className="rounded-full px-3 py-1.5 text-sm hover:bg-surface" aria-label="뒤로">
          ← 뒤로
        </button>
      </div>
      <div className="px-3 pt-3 pb-1 sm:px-4">
      <PostCard
        post={post}
        linkBody={false}
        authed={actions.authed}
        onRequireLogin={actions.requireLogin}
        onToggleLike={actions.toggleLike}
        onToggleBookmark={actions.toggleBookmark}
        onDelete={
          actions.canDelete(post)
            ? async (p) => {
                if (await actions.remove(p)) router.replace('/');
              }
            : undefined
        }
      />
      </div>
      <CommentSection postId={post.id} />
    </>
  );
}
