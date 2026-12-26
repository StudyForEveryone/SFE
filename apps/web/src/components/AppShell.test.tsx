import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ me: null, ready: true }) }));
vi.mock('./SideNav', () => ({ SideNav: () => <nav aria-label="주요 메뉴" /> }));
vi.mock('./RightRail', () => ({ RightRail: () => <aside aria-label="이번 주 배틀과 트렌드" /> }));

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
