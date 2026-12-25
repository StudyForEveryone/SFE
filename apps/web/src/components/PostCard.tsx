'use client';

import type { PostDto } from '@sfe/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { MouseEvent } from 'react';
import { card, cardInteractive } from '@/lib/card';
import { formatRelative } from '@/lib/format';
import { Avatar } from './Avatar';
import { Crown } from './Crown';
import { BookmarkIcon, ChatIcon, HeartIcon } from './icons';
import { RoleBadge } from './RoleBadge';
import { YoutubeEmbed } from './YoutubeEmbed';

export interface PostCardProps {
  post: PostDto;
  authed: boolean;
  onRequireLogin: () => void;
  onToggleLike: (post: PostDto) => void;
  onToggleBookmark: (post: PostDto) => void;
  onDelete?: (post: PostDto) => void;
  /** 상세 화면에서는 본문을 링크로 감싸지 않는다 */
  linkBody?: boolean;
  /** 밈 배틀 순위 (1부터) */
  rank?: number;
}

const MEDALS = ['🥇', '🥈', '🥉'];

export function PostCard({
  post,
  authed,
  onRequireLogin,
  onToggleLike,
  onToggleBookmark,
  onDelete,
  linkBody = true,
  rank,
}: PostCardProps) {
  const router = useRouter();
  // 카드 빈 곳을 누르면 글로 이동. 링크·버튼·영상·글자 선택은 그대로 둔다.
  const openPost = (e: MouseEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest('a, button, iframe, input, textarea')) return;
    if (window.getSelection()?.toString()) return;
    router.push(`/posts/${post.id}`);
  };
  const guard = (fn: (p: PostDto) => void) => () => (authed ? fn(post) : onRequireLogin());
  const body = <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed font-medium">{post.body}</p>;

  return (
    <article
      onClick={linkBody ? openPost : undefined}
      className={`flex gap-3 p-4 ${card} ${linkBody ? cardInteractive : ''}`}
    >
      <Link href={`/u/${post.author.handle}`} className="shrink-0">
        <Avatar handle={post.author.handle} name={post.author.displayName} />
      </Link>
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-x-1.5 text-sm">
          {rank !== undefined && (
            <span aria-label={`${rank}위`} className="mr-0.5 text-lg leading-none font-black">
              {MEDALS[rank - 1] ?? `#${rank}`}
            </span>
          )}
          <Link href={`/u/${post.author.handle}`} className="font-extrabold hover:underline">
            {post.author.displayName}
          </Link>
          <Crown crowned={post.author.crowned} />
          <RoleBadge role={post.author.role} />
          <span className="text-muted">
            @{post.author.handle} ·{' '}
            <time dateTime={post.createdAt} suppressHydrationWarning>
              {formatRelative(post.createdAt)}
            </time>
          </span>
          {post.inBattle && (
            <Link
              href="/battle"
              className="ml-auto rounded-full border border-ink bg-pop-yellow px-2 py-0.5 text-[11px] font-extrabold text-on-pop"
            >
              #밈배틀
            </Link>
          )}
        </header>

        {linkBody ? (
          <Link href={`/posts/${post.id}`} className="block">
            {body}
          </Link>
        ) : (
          body
        )}
        {post.youtubeUrl && <YoutubeEmbed url={post.youtubeUrl} />}

        <footer className="mt-3 flex items-center gap-2 text-[13px] font-bold text-muted">
          <button
            type="button"
            aria-label={post.likedByMe ? '좋아요 취소' : '좋아요'}
            aria-pressed={post.likedByMe}
            onClick={guard(onToggleLike)}
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 transition ${post.likedByMe ? 'bg-pop-peach text-accent' : 'bg-surface hover:text-accent'}`}
          >
            <HeartIcon filled={post.likedByMe} width={16} height={16} />
            <span>{post.likeCount}</span>
          </button>
          <Link href={`/posts/${post.id}`} aria-label="댓글" className="flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 transition hover:bg-pop-mint hover:text-on-pop">
            <ChatIcon width={16} height={16} />
            <span>{post.commentCount}</span>
          </Link>
          <button
            type="button"
            aria-label={post.bookmarkedByMe ? '저장 취소' : '저장'}
            aria-pressed={post.bookmarkedByMe}
            onClick={guard(onToggleBookmark)}
            className={`flex items-center rounded-full px-2.5 py-1 transition ${post.bookmarkedByMe ? 'bg-pop-yellow text-on-pop' : 'bg-surface hover:text-ink'}`}
          >
            <BookmarkIcon filled={post.bookmarkedByMe} width={16} height={16} />
          </button>
          {onDelete && (
            <button type="button" onClick={() => onDelete(post)} className="ml-auto text-xs hover:text-danger">
              삭제
            </button>
          )}
        </footer>
      </div>
    </article>
  );
}
