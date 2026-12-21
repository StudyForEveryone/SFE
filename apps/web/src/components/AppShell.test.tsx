import { render, screen } from '@testing-library/react';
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
