import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ me: null, ready: true }) }));

describe('AppShell footer', () => {
  it('links to the terms and the privacy policy on every page', () => {
    render(<AppShell>content</AppShell>);
    const footer = screen.getByRole('contentinfo');
    expect(footer).toContainElement(screen.getByRole('link', { name: '이용약관' }));
    expect(screen.getByRole('link', { name: '개인정보처리방침' })).toHaveAttribute('href', '/privacy');
  });
});

describe('AppShell header nav', () => {
  it('links 홈 and 트렌드 from the header (the bottom menu is hidden on wide screens)', () => {
    render(<AppShell>content</AppShell>);
    const nav = screen.getByRole('navigation', { name: '주요 메뉴' });
    expect(within(nav).getByRole('link', { name: '트렌드' })).toHaveAttribute('href', '/trending');
    expect(within(nav).getByRole('link', { name: '홈' })).toHaveAttribute('aria-current', 'page');
  });
});
