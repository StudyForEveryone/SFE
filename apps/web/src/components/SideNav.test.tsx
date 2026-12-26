import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SideNav } from './SideNav';

const nav = vi.hoisted(() => ({ path: '/' }));
const auth = vi.hoisted(() => ({ me: null as null | { id: string; handle: string; displayName: string; role?: 'USER' | 'ADMIN' } }));
const api = vi.hoisted(() => ({ getUnreadNotificationCount: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ me: auth.me, ready: true }) }));
vi.mock('@/lib/api', () => ({ api }));
vi.mock('./ThemeToggle', () => ({ ThemeToggle: () => <button type="button">테마</button> }));

const renderNav = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SideNav />
    </QueryClientProvider>,
  );
const menu = () => screen.getByRole('navigation', { name: '주요 메뉴' });

describe('SideNav', () => {
  beforeEach(() => {
    nav.path = '/';
    auth.me = null;
    api.getUnreadNotificationCount.mockResolvedValue({ count: 0 });
  });

  it('lists every tab in order for a logged-in person', () => {
    auth.me = { id: 'u1', handle: 'gilbo', displayName: '길보' };
    renderNav();
    const links = within(menu()).getAllByRole('link');
    expect(links.map((l) => [l.getAttribute('aria-label') ?? l.textContent, l.getAttribute('href')])).toEqual([
      ['SFE 홈', '/'],
      ['홈', '/'],
      ['트렌드', '/trending'],
      ['밈 배틀', '/battle'],
      ['알림', '/notifications'],
      ['저장', '/me/bookmarks'],
      ['프로필', '/u/gilbo'],
      ['글쓰기', '/write'],
    ]);
  });

  it('shows the unread count on 알림', async () => {
    auth.me = { id: 'u1', handle: 'gilbo', displayName: '길보' };
    api.getUnreadNotificationCount.mockResolvedValue({ count: 3 });
    renderNav();
    expect(await within(menu()).findByRole('link', { name: '알림 3개 안 읽음' })).toHaveAttribute('href', '/notifications');
  });

  it('offers 로그인 instead of 알림, 저장 and 프로필 to guests', () => {
    renderNav();
    expect(within(menu()).queryByRole('link', { name: '알림' })).not.toBeInTheDocument();
    expect(within(menu()).queryByRole('link', { name: '저장' })).not.toBeInTheDocument();
    expect(within(menu()).getByRole('link', { name: '로그인' })).toHaveAttribute('href', '/login');
  });

  it('marks the current section, including pages below it', () => {
    nav.path = '/battle/winners';
    renderNav();
    expect(within(menu()).getByRole('link', { name: '밈 배틀' })).toHaveAttribute('aria-current', 'page');
    expect(within(menu()).getByRole('link', { name: '홈' })).not.toHaveAttribute('aria-current');
  });

  it('keeps the theme switch at the bottom', () => {
    renderNav();
    expect(screen.getByRole('button', { name: '테마' })).toBeInTheDocument();
  });

  it('shows 운영 only to admins', () => {
    auth.me = { id: 'a1', handle: 'gilbo', displayName: '길보', role: 'ADMIN' };
    const { unmount } = renderNav();
    expect(within(menu()).getByRole('link', { name: '운영' })).toHaveAttribute('href', '/admin');
    unmount();
    auth.me = { id: 'u1', handle: 'mango', displayName: '망고', role: 'USER' };
    renderNav();
    expect(within(menu()).queryByRole('link', { name: '운영' })).not.toBeInTheDocument();
  });
});
