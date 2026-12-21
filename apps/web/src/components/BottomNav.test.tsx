import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BottomNav } from './BottomNav';

vi.mock('next/navigation', () => ({ usePathname: () => '/' }));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ me: null }) }));

describe('BottomNav', () => {
  it('puts 트렌드 second, linking to /trending', () => {
    render(<BottomNav />);
    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.textContent)).toEqual(['홈', '트렌드', '글쓰기', '저장', '로그인']);
    expect(links[1]).toHaveAttribute('href', '/trending');
  });
});
