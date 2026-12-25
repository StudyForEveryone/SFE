import type { CurrentBattleDto } from '@sfe/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BattleView } from './BattleView';

const auth = vi.hoisted(() => ({ me: null as null | { id: string; role: 'USER' | 'ADMIN' } }));
const api = vi.hoisted(() => ({
  getCurrentBattle: vi.fn(),
  createBattleEntry: vi.fn(),
  getBattleTopics: vi.fn(),
  createBattleTopic: vi.fn(),
  deleteBattleTopic: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }), usePathname: () => '/battle' }));
vi.mock('@/lib/auth', () => ({ useAuth: () => ({ me: auth.me, ready: true }) }));
vi.mock('@/lib/api', () => ({ api }));

const topic = {
  id: 't1',
  title: '월요일 아침 9시의 나',
  description: '한 줄 드립으로 승부',
  startsAt: new Date(Date.now() - 86400_000).toISOString(),
  endsAt: new Date(Date.now() + 3 * 86400_000).toISOString(),
  year: 2026,
  week: 53,
  entryCount: 0,
  closed: false,
};
const withTopic = (over: Partial<CurrentBattleDto> = {}): CurrentBattleDto => ({
  topic,
  entries: [],
  myEntryCount: 0,
  lastWinner: null,
  ...over,
});

const renderView = (initial: CurrentBattleDto) => {
  api.getCurrentBattle.mockResolvedValue(initial);
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <BattleView initial={initial} />
    </QueryClientProvider>,
  );
};

describe('BattleView', () => {
  beforeEach(() => {
    auth.me = null;
    Object.values(api).forEach((f) => f.mockReset());
    api.getBattleTopics.mockResolvedValue([]);
  });

  it('says the next battle is coming when there is no topic', () => {
    renderView({ topic: null, entries: [], myEntryCount: 0, lastWinner: null });
    expect(screen.getByText('다음 배틀 준비 중이에요')).toBeInTheDocument();
  });

  it('shows the topic card with week and countdown, and asks guests to log in', () => {
    renderView(withTopic());
    expect(screen.getByRole('heading', { name: '월요일 아침 9시의 나' })).toBeInTheDocument();
    expect(screen.getByText(/WEEK 53/)).toBeInTheDocument();
    expect(screen.getByText(/^D-/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '로그인하고 참가하기' })).toHaveAttribute('href', '/login?next=%2Fbattle');
  });

  it('lets a logged-in person submit an entry and shows how many are left', async () => {
    auth.me = { id: 'u1', role: 'USER' };
    api.createBattleEntry.mockResolvedValue({ id: 'p1' });
    renderView(withTopic({ myEntryCount: 1 }));
    expect(screen.getByText('2개 남음')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: '드립 쓰기' }), '눈은 떴는데 영혼은 침대');
    await userEvent.click(screen.getByRole('button', { name: '참가' }));
    await waitFor(() => expect(api.createBattleEntry).toHaveBeenCalledWith({ body: '눈은 떴는데 영혼은 침대' }));
  });

  it('shows my own likes on the ranking after logging in, not the guest snapshot', async () => {
    auth.me = { id: 'u1', role: 'USER' };
    const entry = {
      id: 'p1',
      body: '눈은 떴는데 영혼은 침대',
      youtubeUrl: null,
      author: { handle: 'yeon', displayName: '연', role: 'USER' as const, crowned: false },
      likeCount: 1,
      commentCount: 0,
      likedByMe: false,
      bookmarkedByMe: false,
      inBattle: true,
      createdAt: new Date().toISOString(),
    };
    const guest = withTopic({ entries: [entry] });
    api.getCurrentBattle.mockResolvedValue({ ...guest, entries: [{ ...entry, likedByMe: true }] });
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 30_000 } } })}>
        <BattleView initial={guest} />
      </QueryClientProvider>,
    );
    await waitFor(() => expect(screen.getByRole('button', { name: '좋아요 취소' })).toHaveAttribute('aria-pressed', 'true'));
  });

  it('closes the entry box after three entries', () => {
    auth.me = { id: 'u1', role: 'USER' };
    renderView(withTopic({ myEntryCount: 3 }));
    expect(screen.getByText('이번 배틀 드립 3개를 모두 올렸어요')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: '드립 쓰기' })).not.toBeInTheDocument();
  });

  it('shows topic management only to admins', async () => {
    renderView(withTopic());
    expect(screen.queryByText('배틀 주제 관리')).not.toBeInTheDocument();
  });

  it('lets admins schedule a topic', async () => {
    auth.me = { id: 'a1', role: 'ADMIN' };
    api.createBattleTopic.mockResolvedValue({ ...topic, id: 't2' });
    renderView(withTopic());
    expect(await screen.findByText('배틀 주제 관리')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('시작 월요일'), '2027-01-04');
    await userEvent.type(screen.getByLabelText('주제'), '퇴근 1분 전의 나');
    await userEvent.click(screen.getByRole('button', { name: '주제 등록' }));
    await waitFor(() =>
      expect(api.createBattleTopic).toHaveBeenCalledWith({ startsOn: '2027-01-04', title: '퇴근 1분 전의 나', description: undefined }),
    );
  });
});
