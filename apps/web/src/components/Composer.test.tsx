import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Composer } from './Composer';

describe('Composer', () => {
  it('shows a 0 / 500 counter and disables submit until a category and body are set', async () => {
    render(<Composer onSubmit={vi.fn()} />);
    expect(screen.getByText('0 / 500')).toBeInTheDocument();
    const submit = screen.getByRole('button', { name: '올리기' });
    expect(submit).toBeDisabled();

    await userEvent.type(screen.getByRole('textbox', { name: '본문' }), '안녕');
    expect(submit).toBeDisabled(); // 카테고리 미선택
    await userEvent.click(screen.getByRole('radio', { name: '입시' }));
    expect(submit).toBeEnabled();
  });

  it('disables submit and warns over 500 chars', async () => {
    render(<Composer onSubmit={vi.fn()} />);
    await userEvent.click(screen.getByRole('radio', { name: '공부법' }));
    const box = screen.getByRole('textbox', { name: '본문' });
    await userEvent.click(box);
    await userEvent.paste('a'.repeat(501));
    const counter = screen.getByText('501 / 500');
    expect(counter).toHaveClass('text-rose-500');
    expect(screen.getByRole('button', { name: '올리기' })).toBeDisabled();
  });

  it('disables submit for whitespace-only body', async () => {
    render(<Composer onSubmit={vi.fn()} />);
    await userEvent.click(screen.getByRole('radio', { name: '공부법' }));
    await userEvent.type(screen.getByRole('textbox', { name: '본문' }), '   ');
    expect(screen.getByRole('button', { name: '올리기' })).toBeDisabled();
  });

  it('submits category, trimmed body and optional youtube url', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<Composer onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('radio', { name: '진로' }));
    await userEvent.type(screen.getByRole('textbox', { name: '본문' }), '  진로 고민  ');
    await userEvent.type(screen.getByRole('textbox', { name: /유튜브 링크/ }), 'https://youtu.be/abc123');
    await userEvent.click(screen.getByRole('button', { name: '올리기' }));
    expect(onSubmit).toHaveBeenCalledWith({ category: 'CAREER', body: '진로 고민', youtubeUrl: 'https://youtu.be/abc123' });
  });

  it('blocks a non-youtube link with a message', async () => {
    const onSubmit = vi.fn();
    render(<Composer onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('radio', { name: '진로' }));
    await userEvent.type(screen.getByRole('textbox', { name: '본문' }), '글');
    await userEvent.type(screen.getByRole('textbox', { name: /유튜브 링크/ }), 'https://evil.com/x');
    await userEvent.click(screen.getByRole('button', { name: '올리기' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('유튜브 링크만 넣을 수 있어요')).toBeInTheDocument();
  });
});
