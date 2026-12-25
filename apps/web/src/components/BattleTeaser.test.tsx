import type { CurrentBattleDto } from '@sfe/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BattleTeaser } from './BattleTeaser';

vi.mock('@/lib/auth', () => ({ useAuth: () => ({ me: null, ready: true }) }));
vi.mock('@/lib/api', () => ({ api: { getCurrentBattle: vi.fn() } }));

const topic = {
  id: 't1',
  title: '월요일 아침 9시의 나',
  description: null,
  startsAt: new Date(Date.now() - 2 * 86400_000).toISOString(),
  endsAt: new Date(Date.now() + 3 * 86400_000 + 3600_000).toISOString(),
  year: 2026,
  week: 53,
  entryCount: 42,
  closed: false,
};
const renderTeaser = (initial: CurrentBattleDto) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <BattleTeaser initial={initial} />
    </QueryClientProvider>,
  );

describe('BattleTeaser', () => {
  it('shows this week’s topic, time left and entry count, linking to the battle', () => {
    renderTeaser({ topic, entries: [], myEntryCount: 0, lastWinner: null });
    const link = screen.getByRole('link', { name: /월요일 아침 9시의 나/ });
    expect(link).toHaveAttribute('href', '/battle');
    expect(link).toHaveTextContent('마감까지 3일');
    expect(link).toHaveTextContent('42개');
  });

  it('says the next battle is coming when there is no topic', () => {
    renderTeaser({ topic: null, entries: [], myEntryCount: 0, lastWinner: null });
    expect(screen.getByRole('link', { name: /다음 배틀 준비 중/ })).toHaveAttribute('href', '/battle');
  });
});
