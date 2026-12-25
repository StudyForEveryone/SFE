import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { THEME_KEY } from '@/lib/theme';
import { ThemeToggle } from './ThemeToggle';

afterEach(() => {
  document.documentElement.classList.remove('dark');
  localStorage.clear();
});

describe('ThemeToggle', () => {
  it('switches light → dark and remembers the choice', async () => {
    render(<ThemeToggle />);
    await userEvent.click(screen.getByRole('button', { name: '다크 모드로 바꾸기' }));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(await screen.findByRole('button', { name: '라이트 모드로 바꾸기' })).toBeInTheDocument();
  });

  it('starts from the theme already on the page and switches back to light', async () => {
    document.documentElement.classList.add('dark');
    render(<ThemeToggle />);
    await userEvent.click(await screen.findByRole('button', { name: '라이트 모드로 바꾸기' }));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem(THEME_KEY)).toBe('light');
  });
});
