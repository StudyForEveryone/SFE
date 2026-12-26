import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TrendingView } from './TrendingView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/trending',
}));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ me: null, ready: true }) }));
vi.mock('@/lib/api', () => ({
  api: {
    getTrendingVideos: vi.fn().mockResolvedValue({ source: 'MEME', refreshedAt: null, items: [] }),
    getTrendingPosts: vi.fn().mockResolvedValue([]),
  },
}));

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <TrendingView initialVideos={{ source: 'MEME', refreshedAt: null, items: [] }} initialPosts={[]} />
    </QueryClientProvider>,
  );

describe('TrendingView', () => {
  it('opens on the 밈 tab', () => {
    renderView();
    expect(screen.getByRole('tab', { name: '밈' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: '인기' })).toHaveAttribute('aria-selected', 'false');
  });

  it('shows empty states for videos and SFE memes', async () => {
    renderView();
    expect(await screen.findByText('아직 모은 영상이 없어요')).toBeInTheDocument();
    expect(screen.getByText(/유튜브 링크를 넣어 밈을 공유해 보세요/)).toBeInTheDocument();
  });

  it('credits YouTube and links its terms', () => {
    renderView();
    expect(screen.getByRole('link', { name: 'YouTube 서비스 약관' })).toHaveAttribute(
      'href',
      'https://www.youtube.com/t/terms',
    );
  });

  it('pins the tabs to the very top on wide screens, where there is no header', () => {
    renderView();
    const bar = screen.getByRole('tablist', { name: '영상 종류' }).parentElement!;
    expect(bar.className).toMatch(/\btop-14\b/);
    expect(bar.className).toMatch(/\bmd:top-0\b/);
  });
});
