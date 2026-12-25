import type { NotificationsDto } from '@sfe/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationsView } from './NotificationsView';

const api = vi.hoisted(() => ({ getNotifications: vi.fn(), markNotificationsRead: vi.fn() }));
vi.mock('@/lib/api', () => ({ api }));

const author = (handle: string, displayName: string) => ({ handle, displayName, role: 'USER' as const, crowned: false });
const sample: NotificationsDto = {
  items: [
    {
      type: 'COMMENT',
      id: 'n2',
      post: { id: 'p1', excerpt: '오늘 점심 뭐 먹지' },
      actor: author('mango', '망고'),
      commentExcerpt: 'ㅋㅋㅋ 이거 나임',
      createdAt: new Date().toISOString(),
      unread: true,
    },
    {
      type: 'LIKE',
      id: 'like:p1',
      post: { id: 'p1', excerpt: '오늘 점심 뭐 먹지' },
      actors: [author('jun', '준'), author('yeon', '연')],
      actorCount: 12,
      createdAt: new Date().toISOString(),
      unread: false,
    },
    {
      type: 'LIKE',
      id: 'like:p2',
      post: { id: 'p2', excerpt: '두 번째 글' },
      actors: [author('jun', '준')],
      actorCount: 1,
      createdAt: new Date().toISOString(),
      unread: false,
    },
  ],
};

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <NotificationsView viewerId="u1" />
    </QueryClientProvider>,
  );

describe('NotificationsView', () => {
  beforeEach(() => {
    api.getNotifications.mockReset();
    api.markNotificationsRead.mockReset().mockResolvedValue(undefined);
  });

  it('renders grouped likes and comments, each linking to its post', async () => {
    api.getNotifications.mockResolvedValue(sample);
    renderView();
    expect(await screen.findByText('준님 외 11명이 회원님 글을 좋아해요')).toBeInTheDocument();
    expect(screen.getByText('준님이 회원님 글을 좋아해요')).toBeInTheDocument();
    expect(screen.getByText('망고님이 댓글을 남겼어요: ㅋㅋㅋ 이거 나임')).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/posts/p1', '/posts/p1', '/posts/p2']);
    expect(screen.getAllByText('새 알림')).toHaveLength(1);
  });

  it('marks read up to the newest notification it showed', async () => {
    api.getNotifications.mockResolvedValue(sample);
    renderView();
    await waitFor(() => expect(api.markNotificationsRead).toHaveBeenCalledTimes(1));
    expect(api.markNotificationsRead).toHaveBeenCalledWith(sample.items[0].createdAt);
  });

  it('waits for fresh data instead of marking a cached list read', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } });
    const stale = { items: [{ ...sample.items[1], createdAt: '2026-12-01T00:00:00.000Z' }] };
    qc.setQueryData(['notifications', 'list', 'u1'], stale);
    const fresh = { items: [{ ...sample.items[0], createdAt: '2026-12-25T09:00:00.000Z' }, ...stale.items] };
    api.getNotifications.mockResolvedValue(fresh);
    render(
      <QueryClientProvider client={qc}>
        <NotificationsView viewerId="u1" />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(api.markNotificationsRead).toHaveBeenCalledTimes(1));
    expect(api.markNotificationsRead).toHaveBeenCalledWith('2026-12-25T09:00:00.000Z');
  });

  it('shows an empty state and does not call mark-read', async () => {
    api.getNotifications.mockResolvedValue({ items: [] });
    renderView();
    expect(await screen.findByText(/아직 알림이 없어요/)).toBeInTheDocument();
    expect(api.markNotificationsRead).not.toHaveBeenCalled();
  });

  it('announces battle results, with a winner-specific line', async () => {
    api.getNotifications.mockResolvedValue({
      items: [
        {
          type: 'BATTLE_RESULT',
          id: 'b1',
          post: { id: 'p9', excerpt: '알람 5개 맞췄는데' },
          topicTitle: '월요일 아침 9시의 나',
          winner: author('yeon', '연'),
          won: false,
          createdAt: new Date().toISOString(),
          unread: true,
        },
        {
          type: 'BATTLE_RESULT',
          id: 'b2',
          post: { id: 'p8', excerpt: '내 드립' },
          topicTitle: '지난 주제',
          winner: author('me', '나'),
          won: true,
          createdAt: new Date().toISOString(),
          unread: false,
        },
      ],
    });
    renderView();
    expect(await screen.findByText("'월요일 아침 9시의 나' 밈 배틀 결과: 연님이 우승했어요 👑")).toBeInTheDocument();
    expect(screen.getByText("👑 '지난 주제' 밈 배틀에서 우승했어요!")).toBeInTheDocument();
  });
});
