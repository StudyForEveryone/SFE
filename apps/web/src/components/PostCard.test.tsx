import type { PostDto } from '@sfe/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PostCard } from './PostCard';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const post = (over: Partial<PostDto> = {}): PostDto => ({
  id: 'p1',
  body: '6모 국어 3등급→1등급,\n바꾼 건 딱 하나',
  youtubeUrl: null,
  author: { handle: 'goh3', displayName: '고3생존기', role: 'USER', crowned: false },
  likeCount: 128,
  commentCount: 24,
  likedByMe: false,
  bookmarkedByMe: false,
  inBattle: false,
  createdAt: new Date().toISOString(),
  ...over,
});

const noop = () => {};

describe('PostCard', () => {
  it('renders body, author and counts, with no category label', () => {
    render(<PostCard post={post()} authed={false} onRequireLogin={noop} onToggleLike={noop} onToggleBookmark={noop} />);
    expect(screen.getByText(/바꾼 건 딱 하나/)).toBeInTheDocument();
    expect(screen.getByText('고3생존기')).toBeInTheDocument();
    expect(screen.getByText('128')).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.queryByText('공부법')).not.toBeInTheDocument();
  });

  it('shows the 운영진 badge only for ADMIN authors', () => {
    const { rerender } = render(
      <PostCard post={post()} authed={false} onRequireLogin={noop} onToggleLike={noop} onToggleBookmark={noop} />,
    );
    expect(screen.queryByText('운영진')).not.toBeInTheDocument();
    rerender(
      <PostCard
        post={post({ author: { handle: 'sfe_official', displayName: 'SFE 운영진', role: 'ADMIN', crowned: false } })}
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

describe('PostCard as a floating card', () => {
  it('opens the post when the card itself is clicked', async () => {
    push.mockClear();
    render(<PostCard post={post()} authed={false} onRequireLogin={noop} onToggleLike={noop} onToggleBookmark={noop} />);
    await userEvent.click(screen.getByRole('article'));
    expect(push).toHaveBeenCalledWith('/posts/p1');
  });

  it('does not open the post when a button inside the card is clicked', async () => {
    push.mockClear();
    const onToggleLike = vi.fn();
    render(<PostCard post={post()} authed onRequireLogin={noop} onToggleLike={onToggleLike} onToggleBookmark={noop} />);
    await userEvent.click(screen.getByRole('button', { name: '좋아요' }));
    expect(onToggleLike).toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it('is not clickable on the post detail page', async () => {
    push.mockClear();
    render(
      <PostCard post={post()} authed={false} onRequireLogin={noop} onToggleLike={noop} onToggleBookmark={noop} linkBody={false} />,
    );
    await userEvent.click(screen.getByRole('article'));
    expect(push).not.toHaveBeenCalled();
  });
});

describe('PostCard battle marks', () => {
  it('shows a #밈배틀 chip linking to the battle for battle entries', () => {
    render(<PostCard post={post({ inBattle: true })} authed={false} onRequireLogin={noop} onToggleLike={noop} onToggleBookmark={noop} />);
    expect(screen.getByRole('link', { name: '#밈배틀' })).toHaveAttribute('href', '/battle');
  });

  it('puts a crown next to last week’s winner', () => {
    render(
      <PostCard
        post={post({ author: { handle: 'goh3', displayName: '고3생존기', role: 'USER', crowned: true } })}
        authed={false}
        onRequireLogin={noop}
        onToggleLike={noop}
        onToggleBookmark={noop}
      />,
    );
    expect(screen.getByLabelText('주간 밈 배틀 우승자')).toHaveTextContent('👑');
  });

  it('shows a medal when ranked', () => {
    render(<PostCard post={post()} rank={1} authed={false} onRequireLogin={noop} onToggleLike={noop} onToggleBookmark={noop} />);
    expect(screen.getByLabelText('1위')).toHaveTextContent('🥇');
  });
});
