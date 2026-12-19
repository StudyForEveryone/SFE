import { CATEGORY_LABEL, type PostDto } from '@sfe/shared';
import Link from 'next/link';
import { formatRelative } from '@/lib/format';
import { Avatar } from './Avatar';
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
}

export function PostCard({
  post,
  authed,
  onRequireLogin,
  onToggleLike,
  onToggleBookmark,
  onDelete,
  linkBody = true,
}: PostCardProps) {
  const guard = (fn: (p: PostDto) => void) => () => (authed ? fn(post) : onRequireLogin());
  const body = <p className="mt-1 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{post.body}</p>;

  return (
    <article className="flex gap-3 border-b border-line px-4 py-4">
      <Link href={`/u/${post.author.handle}`} className="shrink-0">
        <Avatar handle={post.author.handle} name={post.author.displayName} />
      </Link>
      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-x-1.5 text-sm">
          <Link href={`/u/${post.author.handle}`} className="font-semibold hover:underline">
            {post.author.displayName}
          </Link>
          <RoleBadge role={post.author.role} />
          <span className="text-muted">
            @{post.author.handle} ·{' '}
            <time dateTime={post.createdAt} suppressHydrationWarning>
              {formatRelative(post.createdAt)}
            </time>
          </span>
          <span className="ml-auto rounded-full bg-surface px-2 py-0.5 text-xs text-muted">
            {CATEGORY_LABEL[post.category]}
          </span>
        </header>

        {linkBody ? (
          <Link href={`/posts/${post.id}`} className="block">
            {body}
          </Link>
        ) : (
          body
        )}
        {post.youtubeUrl && <YoutubeEmbed url={post.youtubeUrl} />}

        <footer className="mt-3 flex items-center gap-6 text-sm text-muted">
          <button
            type="button"
            aria-label={post.likedByMe ? '좋아요 취소' : '좋아요'}
            aria-pressed={post.likedByMe}
            onClick={guard(onToggleLike)}
            className={`flex items-center gap-1.5 transition hover:text-rose-500 ${post.likedByMe ? 'text-rose-500' : ''}`}
          >
            <HeartIcon filled={post.likedByMe} />
            <span>{post.likeCount}</span>
          </button>
          <Link href={`/posts/${post.id}`} aria-label="댓글" className="flex items-center gap-1.5 hover:text-brand-600">
            <ChatIcon />
            <span>{post.commentCount}</span>
          </Link>
          <button
            type="button"
            aria-label={post.bookmarkedByMe ? '저장 취소' : '저장'}
            aria-pressed={post.bookmarkedByMe}
            onClick={guard(onToggleBookmark)}
            className={`flex items-center transition hover:text-brand-600 ${post.bookmarkedByMe ? 'text-brand-600' : ''}`}
          >
            <BookmarkIcon filled={post.bookmarkedByMe} />
          </button>
          {onDelete && (
            <button type="button" onClick={() => onDelete(post)} className="ml-auto text-xs hover:text-rose-500">
              삭제
            </button>
          )}
        </footer>
      </div>
    </article>
  );
}
