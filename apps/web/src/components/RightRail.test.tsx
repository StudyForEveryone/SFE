import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RightRail } from './RightRail';

const api = vi.hoisted(() => ({ getCurrentBattle: vi.fn(), getTrendingVideos: vi.fn() }));
vi.mock('@/lib/api', () => ({ api }));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ me: null, ready: true }) }));

const topic = {
  id: 't1',
  title: '월요일 아침 9시의 나',
  description: null,
  startsAt: new Date(Date.now() - 86400_000).toISOString(),
  endsAt: new Date(Date.now() + 3 * 86400_000 + 3600_000).toISOString(),
  year: 2026,
  week: 53,
  entryCount: 4,
  closed: false,
};
const entry = (id: string, body: string) => ({ id, body, likeCount: 1 });
const video = (n: number) => ({ youtubeId: `v${n}`, title: `밈 영상 ${n}` });

const renderRail = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RightRail />
    </QueryClientProvider>,
  );

describe('RightRail', () => {
  beforeEach(() => {
    api.getCurrentBattle.mockResolvedValue({ topic: null, entries: [], myEntryCount: 0, lastWinner: null });
    api.getTrendingVideos.mockResolvedValue({ source: 'MEME', items: [] });
  });

  it('shows this week’s battle with the top three entries', async () => {
    api.getCurrentBattle.mockResolvedValue({
      topic,
      entries: [entry('a', '1등 드립'), entry('b', '2등 드립'), entry('c', '3등 드립'), entry('d', '4등 드립')],
      myEntryCount: 0,
      lastWinner: null,
    });
    renderRail();
    const link = await screen.findByRole('link', { name: /월요일 아침 9시의 나/ });
    expect(link).toHaveAttribute('href', '/battle');
    expect(link).toHaveTextContent('마감까지 3일');
    expect(link).toHaveTextContent('1등 드립');
    expect(link).toHaveTextContent('3등 드립');
    expect(link).not.toHaveTextContent('4등 드립');
  });

  it('says the next battle is coming when there is none', async () => {
    renderRail();
    expect(await screen.findByRole('link', { name: /다음 배틀 준비 중/ })).toHaveAttribute('href', '/battle');
  });

  it('lists the top five trending memes, linking to the trending page', async () => {
    api.getTrendingVideos.mockResolvedValue({ source: 'MEME', items: [1, 2, 3, 4, 5, 6].map(video) });
    renderRail();
    expect(await screen.findByText('밈 영상 5')).toBeInTheDocument();
    expect(screen.queryByText('밈 영상 6')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /지금 뜨는 밈/ })).toHaveAttribute('href', '/trending');
    expect(api.getTrendingVideos).toHaveBeenCalledWith('MEME');
  });

  it('does not claim there is no battle while loading or when the request fails', async () => {
    api.getCurrentBattle.mockRejectedValue(new Error('down'));
    api.getTrendingVideos.mockRejectedValue(new Error('down'));
    renderRail();
    expect(screen.queryByText(/다음 배틀 준비 중/)).not.toBeInTheDocument(); // 불러오는 중
    await waitFor(() => expect(api.getCurrentBattle).toHaveBeenCalled());
    expect(await screen.findByRole('link', { name: /밈 배틀/ })).toHaveAttribute('href', '/battle');
    expect(screen.queryByText(/다음 배틀 준비 중/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /지금 뜨는 밈/ })).not.toBeInTheDocument();
  });
});
