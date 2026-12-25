const S = 1000;
const M = 60 * S;
const H = 60 * M;
const D = 24 * H;
const pad = (n: number) => String(n).padStart(2, '0');

/** "D-3 · 14:22:05", 마지막 날은 "05:03:09", 끝나면 "마감". */
export function formatCountdown(ms: number): string {
  if (ms <= 0) return '마감';
  const d = Math.floor(ms / D);
  const clock = `${pad(Math.floor((ms % D) / H))}:${pad(Math.floor((ms % H) / M))}:${pad(Math.floor((ms % M) / S))}`;
  return d > 0 ? `D-${d} · ${clock}` : clock;
}

/** 홈 스티커용 짧은 문구. */
export function deadlineLabel(ms: number): string {
  if (ms <= 0) return '마감';
  const d = Math.floor(ms / D);
  return d >= 1 ? `마감까지 ${d}일` : '오늘 마감';
}

export const battleKeys = {
  all: ['battle'] as const,
  current: (viewer: string) => ['battle', 'current', viewer] as const,
  topics: ['battle', 'topics'] as const,
};

/** 참가작 목록은 글 캐시('posts'로 시작)에 둬서 좋아요가 어디서 눌려도 같이 바뀐다. */
export const battlePostKeys = {
  entries: (topicId: string, viewer: string) => ['posts', 'battle', topicId, viewer] as const,
  winners: (viewer: string) => ['posts', 'battle-winners', viewer] as const,
};
