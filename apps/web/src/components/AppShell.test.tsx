import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';

const nav = vi.hoisted(() => ({ path: '/trending' }));
const auth = vi.hoisted(() => ({ me: null as null | { id: string }, ready: true }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.path }));
vi.mock('@/lib/auth', () => ({ useAuth: () => auth }));
vi.mock('./SideNav', () => ({ SideNav: () => <nav aria-label="주요 메뉴" /> }));
vi.mock('./RightRail', () => ({ RightRail: () => <aside aria-label="이번 주 배틀과 트렌드" /> }));

beforeEach(() => {
  nav.path = '/trending';
  auth.me = null;
  auth.ready = true;
  localStorage.clear();
});

describe('AppShell footer', () => {
  it('links to the terms and the privacy policy on every page', () => {
    render(<AppShell>content</AppShell>);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toContainElement(screen.getByRole('link', { name: '이용약관' }));
    expect(screen.getByRole('link', { name: '개인정보처리방침' })).toHaveAttribute('href', '/privacy');
  });
});

describe('AppShell layout', () => {
  it('has the side menu and side panel for wide screens next to the mobile header and tabs', () => {
    render(<AppShell>content</AppShell>);
    expect(screen.getByRole('navigation', { name: '주요 메뉴' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: '하단 메뉴' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: '이번 주 배틀과 트렌드' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent('content');
  });
});

describe('AppShell front door', () => {
  const chrome = () => screen.queryByRole('navigation', { name: '주요 메뉴' });

  it('shows the login page full screen, without menus', () => {
    nav.path = '/login';
    render(<AppShell>로그인</AppShell>);
    expect(chrome()).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: '하단 메뉴' })).not.toBeInTheDocument();
    expect(screen.getByText('로그인')).toBeInTheDocument();
  });

  it('greets guests at / with the login page instead of the app', () => {
    nav.path = '/';
    render(<AppShell>홈</AppShell>);
    expect(chrome()).not.toBeInTheDocument();
  });

  it('opens the app at / right away when this browser has a session', () => {
    nav.path = '/';
    auth.ready = false; // 아직 확인 중이어도 기다리지 않는다
    localStorage.setItem('sfe.refresh', 'rt');
    render(<AppShell>홈</AppShell>);
    expect(chrome()).toBeInTheDocument();
  });

  it('keeps shared links open to guests', () => {
    nav.path = '/posts/p1';
    render(<AppShell>글</AppShell>);
    expect(chrome()).toBeInTheDocument();
  });
});
