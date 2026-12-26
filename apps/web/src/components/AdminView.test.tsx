import type { AdminStatsDto, AdminUserDto } from '@sfe/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminView } from './AdminView';

const auth = vi.hoisted(() => ({ me: null as null | { id: string; role: 'USER' | 'ADMIN' }, ready: true }));
const api = vi.hoisted(() => ({ getAdminStats: vi.fn(), getAdminUsers: vi.fn(), getFeed: vi.fn() }));
vi.mock('@/lib/auth', () => ({ useAuth: () => auth }));
vi.mock('@/lib/api', () => ({ api }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }), usePathname: () => '/admin' }));
vi.mock('./Feed', () => ({ Feed: () => <p>최근 글 목록</p> }));

const stats: AdminStatsDto = {
  totalUsers: 1284,
  newUsersToday: 12,
  postsLast7Days: 342,
  postsPrev7Days: 290,
  likesToday: 1780,
  commentsToday: 271,
  signupsLast7Days: [
    { date: '2026-12-20', count: 3 },
    { date: '2026-12-21', count: 5 },
    { date: '2026-12-22', count: 2 },
    { date: '2026-12-23', count: 8 },
    { date: '2026-12-24', count: 6 },
    { date: '2026-12-25', count: 11 },
    { date: '2026-12-26', count: 7 },
  ],
};
const user = (handle: string, over: Partial<AdminUserDto> = {}): AdminUserDto => ({
  handle,
  displayName: handle,
  role: 'USER',
  provider: 'GOOGLE',
  crowned: false,
  postCount: 2,
  createdAt: '2026-12-26T01:00:00.000Z',
  ...over,
});

const renderView = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AdminView />
    </QueryClientProvider>,
  );

describe('AdminView', () => {
  beforeEach(() => {
    auth.me = { id: 'a1', role: 'ADMIN' };
    auth.ready = true;
    Object.values(api).forEach((f) => f.mockReset());
    api.getAdminStats.mockResolvedValue(stats);
    api.getAdminUsers.mockResolvedValue({ items: [user('mango_daily', { displayName: '망고' })], nextCursor: null });
  });

  it('keeps non-admins out without asking the server', () => {
    auth.me = { id: 'u1', role: 'USER' };
    renderView();
    expect(screen.getByText('운영진만 볼 수 있어요')).toBeInTheDocument();
    expect(api.getAdminStats).not.toHaveBeenCalled();
    expect(api.getAdminUsers).not.toHaveBeenCalled();
  });

  it('shows the four numbers', async () => {
    renderView();
    const members = await screen.findByRole('group', { name: '전체 회원' });
    expect(members).toHaveTextContent('1,284');
    expect(members).toHaveTextContent('오늘 +12');
    expect(screen.getByRole('group', { name: '최근 7일 새 글' })).toHaveTextContent('342');
    expect(screen.getByRole('group', { name: '최근 7일 새 글' })).toHaveTextContent('이전 7일보다 +18%');
    expect(screen.getByRole('group', { name: '오늘 좋아요·댓글' })).toHaveTextContent('2,051');
  });

  it('charts the last 7 days of signups with a readable version', async () => {
    renderView();
    const chart = await screen.findByRole('group', { name: '최근 7일 가입' });
    expect(within(chart).getAllByRole('listitem')).toHaveLength(7);
    expect(within(chart).getByText('12월 25일 11명')).toBeInTheDocument();
  });

  it('lists members linking to their profiles', async () => {
    renderView();
    const link = await screen.findByRole('link', { name: /망고/ });
    expect(link).toHaveAttribute('href', '/u/mango_daily');
    expect(link).toHaveTextContent('@mango_daily');
    expect(link).toHaveTextContent('구글');
  });

  it('searches and re-sorts members', async () => {
    renderView();
    await screen.findByRole('link', { name: /망고/ });
    await userEvent.type(screen.getByRole('searchbox', { name: '회원 검색' }), 'jun');
    await waitFor(() => expect(api.getAdminUsers).toHaveBeenLastCalledWith({ sort: 'recent', q: 'jun', cursor: undefined }));
    await userEvent.click(screen.getByRole('button', { name: '글 많은 순' }));
    await waitFor(() => expect(api.getAdminUsers).toHaveBeenLastCalledWith({ sort: 'posts', q: 'jun', cursor: undefined }));
  });

  it('loads more members on request', async () => {
    api.getAdminUsers
      .mockResolvedValueOnce({ items: [user('first_one')], nextCursor: '30' })
      .mockResolvedValueOnce({ items: [user('second_one')], nextCursor: null });
    renderView();
    await userEvent.click(await screen.findByRole('button', { name: '더 보기' }));
    expect(await screen.findByRole('link', { name: /second_one/ })).toBeInTheDocument();
    expect(api.getAdminUsers).toHaveBeenLastCalledWith({ sort: 'recent', q: undefined, cursor: '30' });
    expect(screen.queryByRole('button', { name: '더 보기' })).not.toBeInTheDocument();
  });

  it('links to battle and trending management and shows recent posts', async () => {
    renderView();
    expect(await screen.findByRole('link', { name: /배틀 주제 관리/ })).toHaveAttribute('href', '/battle');
    expect(screen.getByRole('link', { name: /트렌드 영상 숨기기/ })).toHaveAttribute('href', '/trending');
    expect(screen.getByText('최근 글 목록')).toBeInTheDocument();
  });
});
