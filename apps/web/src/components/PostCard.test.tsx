import type { PostDto } from '@sfe/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PostCard } from './PostCard';

const post = (over: Partial<PostDto> = {}): PostDto => ({
  id: 'p1',
  category: 'STUDY',
  body: '6모 국어 3등급→1등급,\n바꾼 건 딱 하나',
  youtubeUrl: null,
  author: { handle: 'goh3', displayName: '고3생존기', role: 'USER' },
  likeCount: 128,
  commentCount: 24,
  likedByMe: false,
  bookmarkedByMe: false,
  createdAt: new Date().toISOString(),
  ...over,
});

const noop = () => {};

describe('PostCard', () => {
  it('renders body, author, counts and category', () => {
    render(<PostCard post={post()} authed={false} onRequireLogin={noop} onToggleLike={noop} onToggleBookmark={noop} />);
    expect(screen.getByText(/바꾼 건 딱 하나/)).toBeInTheDocument();
    expect(screen.getByText('고3생존기')).toBeInTheDocument();
    expect(screen.getByText('128')).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('공부법')).toBeInTheDocument();
  });

  it('shows the 운영진 badge only for ADMIN authors', () => {
    const { rerender } = render(
      <PostCard post={post()} authed={false} onRequireLogin={noop} onToggleLike={noop} onToggleBookmark={noop} />,
    );
    expect(screen.queryByText('운영진')).not.toBeInTheDocument();
    rerender(
      <PostCard
        post={post({ author: { handle: 'sfe_official', displayName: 'SFE 운영진', role: 'ADMIN' } })}
        authed={false}
        onRequireLogin={noop}
        onToggleLike={noop}
        onToggleBookmark={noop}
      />,
    );
    expect(screen.getByText('운영진')).toBeInTheDocument();
  });

  it('asks for login instead of liking when anonymous', async () => {
    const onRequireLogin = vi.fn();
    const onToggleLike = vi.fn();
    render(
      <PostCard post={post()} authed={false} onRequireLogin={onRequireLogin} onToggleLike={onToggleLike} onToggleBookmark={noop} />,
    );
    await userEvent.click(screen.getByRole('button', { name: /좋아요/ }));
    expect(onRequireLogin).toHaveBeenCalledOnce();
    expect(onToggleLike).not.toHaveBeenCalled();
  });

  it('toggles like/bookmark when logged in', async () => {
    const onToggleLike = vi.fn();
    const onToggleBookmark = vi.fn();
    const liked = post({ likedByMe: true });
    render(
      <PostCard post={liked} authed onRequireLogin={noop} onToggleLike={onToggleLike} onToggleBookmark={onToggleBookmark} />,
    );
    const like = screen.getByRole('button', { name: /좋아요/ });
    expect(like).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(like);
    await userEvent.click(screen.getByRole('button', { name: /저장/ }));
    expect(onToggleLike).toHaveBeenCalledWith(liked);
    expect(onToggleBookmark).toHaveBeenCalledOnce();
  });

  it('embeds youtube with the privacy-enhanced domain', () => {
    render(
      <PostCard
        post={post({ youtubeUrl: 'https://youtu.be/dQw4w9WgXcQ' })}
        authed={false}
        onRequireLogin={noop}
        onToggleLike={noop}
        onToggleBookmark={noop}
      />,
    );
    const iframe = document.querySelector('iframe');
    expect(iframe?.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  });
});
