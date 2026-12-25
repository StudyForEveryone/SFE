import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationBell } from './NotificationBell';

const auth = vi.hoisted(() => ({ me: null as null | { id: string } }));
const getUnreadNotificationCount = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ me: auth.me, ready: true }) }));
vi.mock('@/lib/api', () => ({ api: { getUnreadNotificationCount } }));

const renderBell = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <NotificationBell />
    </QueryClientProvider>,
  );

describe('NotificationBell', () => {
  beforeEach(() => getUnreadNotificationCount.mockReset());

  it('is hidden when logged out', () => {
    auth.me = null;
    const { container } = renderBell();
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the unread count and links to the notifications page', async () => {
    auth.me = { id: 'u1' };
    getUnreadNotificationCount.mockResolvedValue({ count: 3 });
    renderBell();
    const link = await screen.findByRole('link', { name: '알림 3개 안 읽음' });
    expect(link).toHaveAttribute('href', '/notifications');
    expect(link).toHaveTextContent('3');
  });

  it('caps the badge at 99+', async () => {
    auth.me = { id: 'u1' };
    getUnreadNotificationCount.mockResolvedValue({ count: 150 });
    renderBell();
    expect(await screen.findByRole('link', { name: '알림 150개 안 읽음' })).toHaveTextContent('99+');
  });

  it('shows no badge when everything is read', async () => {
    auth.me = { id: 'u1' };
    getUnreadNotificationCount.mockResolvedValue({ count: 0 });
    renderBell();
    expect(await screen.findByRole('link', { name: '알림' })).toHaveTextContent('');
  });
});
