'use client';

import { COMMENT_MAX, CreateCommentInput, type CommentDto } from '@sfe/shared';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { formatRelative } from '@/lib/format';
import { updatePostEverywhere } from '@/lib/post-cache';
import { usePostActions } from '@/lib/use-post-actions';
import { Avatar } from './Avatar';
import { Crown } from './Crown';
import { RoleBadge } from './RoleBadge';

export function CommentSection({ postId }: { postId: string }) {
  const qc = useQueryClient();
  const { me } = useAuth();
  const { requireLogin } = usePostActions();
  const key = ['comments', postId];
  const q = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => api.getComments(postId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

  const bumpCount = (delta: number) =>
    updatePostEverywhere(qc, postId, (p) => ({ ...p, commentCount: Math.max(0, p.commentCount + delta) }));

  async function remove(c: CommentDto) {
    if (!window.confirm('댓글을 삭제할까요?')) return;
    await api.deleteComment(c.id);
    bumpCount(-1);
    await qc.invalidateQueries({ queryKey: key });
  }

  const comments = q.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <section aria-label="댓글">
      {me ? (
        <CommentForm
          onSubmit={async (body) => {
            await api.createComment(postId, { body });
            bumpCount(1);
            await qc.invalidateQueries({ queryKey: key });
          }}
        />
      ) : (
        <button onClick={requireLogin} className="w-full border-b border-line p-4 text-left text-sm text-muted hover:bg-surface">
          로그인하고 댓글 남기기
        </button>
      )}

      {q.isPending && <p className="p-6 text-center text-sm text-muted">댓글 불러오는 중…</p>}
      {q.isError && <p className="p-6 text-center text-sm text-muted">댓글을 불러오지 못했어요.</p>}
      {q.isSuccess && comments.length === 0 && (
        <p className="p-6 text-center text-sm text-muted">첫 댓글을 남겨보세요 ✍️</p>
      )}
      <ul>
        {comments.map((c) => (
          <li key={c.id} className="flex gap-3 border-b border-line px-4 py-3">
            <Link href={`/u/${c.author.handle}`}>
              <Avatar handle={c.author.handle} name={c.author.displayName} size={32} />
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm">
                <span className="font-extrabold">{c.author.displayName}</span>
                <Crown crowned={c.author.crowned} />
                <RoleBadge role={c.author.role} />
                <time className="text-muted" dateTime={c.createdAt} suppressHydrationWarning>
                  · {formatRelative(c.createdAt)}
                </time>
                {me && (me.handle === c.author.handle || me.role === 'ADMIN') && (
                  <button onClick={() => void remove(c)} className="ml-auto text-xs text-muted hover:text-danger">
                    삭제
                  </button>
                )}
              </div>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-[14px]">{c.body}</p>
            </div>
          </li>
        ))}
      </ul>
      {q.hasNextPage && (
        <button onClick={() => void q.fetchNextPage()} className="w-full p-4 text-sm font-semibold text-ink">
          댓글 더 보기
        </button>
      )}
    </section>
  );
}

function CommentForm({ onSubmit }: { onSubmit: (body: string) => Promise<void> }) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = CreateCommentInput.safeParse({ body }).success;

  async function handle(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(body.trim());
      setBody('');
    } catch {
      setError('댓글을 남기지 못했어요.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handle} className="flex items-end gap-2 border-b border-line p-4">
      <div className="flex-1">
        <textarea
          aria-label="댓글"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={2}
          placeholder="따뜻한 한마디나 질문을 남겨주세요"
          className="w-full resize-none rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm outline-none focus:shadow-sticker"
        />
        <div className="flex justify-between text-xs">
          <span className="text-danger">{error}</span>
          <span className={body.length > COMMENT_MAX ? 'text-danger' : 'text-muted'}>
            {body.length} / {COMMENT_MAX}
          </span>
        </div>
      </div>
      <button
        type="submit"
        disabled={!valid || busy}
        className="mb-5 rounded-full bg-ink px-4 py-2 text-sm font-extrabold text-paper hover:opacity-85 disabled:opacity-40"
      >
        등록
      </button>
    </form>
  );
}
