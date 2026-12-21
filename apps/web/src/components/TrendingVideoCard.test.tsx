import type { TrendingVideoDto } from '@sfe/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TrendingVideoCard } from './TrendingVideoCard';

const video = (over: Partial<TrendingVideoDto> = {}): TrendingVideoDto => ({
  youtubeId: 'abc123',
  title: '고양이 밈 모음',
  channelTitle: '냥채널',
  thumbnailUrl: 'https://i.ytimg.com/vi/abc123/hqdefault.jpg',
  viewCount: 120_000,
  publishedAt: new Date().toISOString(),
  rank: 1,
  hidden: false,
  ...over,
});

const noop = () => {};

describe('TrendingVideoCard', () => {
  it('shows a thumbnail first and swaps in the player on click', async () => {
    const { container } = render(<TrendingVideoCard video={video()} isAdmin={false} onHide={noop} onUnhide={noop} />);
    expect(screen.getByText('고양이 밈 모음')).toBeInTheDocument();
    expect(screen.getByText('냥채널')).toBeInTheDocument();
    expect(screen.getByText(/조회수 12만회/)).toBeInTheDocument();
    expect(container.querySelector('iframe')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: '고양이 밈 모음 재생' }));
    const iframe = container.querySelector('iframe');
    // 한 번 누르면 바로 재생 (두 번 누르지 않게)
    expect(iframe?.getAttribute('src')).toBe('https://www.youtube-nocookie.com/embed/abc123?autoplay=1');
    expect(iframe?.getAttribute('allow')).toContain('autoplay');
  });

  it('shows the hide button only to admins', async () => {
    const onHide = vi.fn();
    const { rerender } = render(<TrendingVideoCard video={video()} isAdmin={false} onHide={onHide} onUnhide={noop} />);
    expect(screen.queryByRole('button', { name: '숨기기' })).not.toBeInTheDocument();

    rerender(<TrendingVideoCard video={video()} isAdmin onHide={onHide} onUnhide={noop} />);
    await userEvent.click(screen.getByRole('button', { name: '숨기기' }));
    expect(onHide).toHaveBeenCalledWith('abc123');
  });

  it('lets admins unhide a hidden video', async () => {
    const onUnhide = vi.fn();
    render(<TrendingVideoCard video={video({ hidden: true })} isAdmin onHide={noop} onUnhide={onUnhide} />);
    expect(screen.getByText('숨김')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '숨김 해제' }));
    expect(onUnhide).toHaveBeenCalledWith('abc123');
  });
});
