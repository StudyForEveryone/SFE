import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HomeGate } from './HomeGate';

const auth = vi.hoisted(() => ({ me: null as null | { id: string }, ready: true }));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ ...auth, login: vi.fn(), loginWithGoogle: vi.fn() }) }));
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('./HomeStickers', () => ({ HomeStickers: () => null }));
vi.mock('./HomeFeed', () => ({ HomeFeed: () => <p>피드</p> }));

describe('HomeGate', () => {
  beforeEach(() => {
    auth.me = null;
    auth.ready = true;
    localStorage.clear();
  });

  it('shows guests the login page with the brand side', () => {
    render(<HomeGate />);
    expect(screen.getByRole('heading', { name: '시작하기' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'SFE 소개' })).toHaveTextContent('지금 이 순간');
    expect(screen.getAllByRole('img', { name: 'SFE' }).length).toBeGreaterThan(0);
    expect(screen.queryByText('피드')).not.toBeInTheDocument();
  });

  it('shows the feed when this browser has a session, without waiting', () => {
    auth.ready = false;
    localStorage.setItem('sfe.refresh', 'rt');
    render(<HomeGate />);
    expect(screen.getByText('피드')).toBeInTheDocument();
  });

  it('falls back to the login page when the saved session turns out dead', () => {
    localStorage.setItem('sfe.refresh', 'rt');
    auth.ready = true; // 확인 끝났는데 로그인 안 됨
    render(<HomeGate />);
    expect(screen.getByRole('heading', { name: '시작하기' })).toBeInTheDocument();
  });
});
