const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const dayFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric' });

/** "방금", "5분", "2시간", "3일", 7일 이후는 "11월 2일" (한국 시간 기준). */
export function formatRelative(iso: string, now: number = Date.now()): string {
  const t = new Date(iso).getTime();
  const diff = Math.max(0, now - t);
  if (diff < MIN) return '방금';
  if (diff < HOUR) return `${Math.floor(diff / MIN)}분`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간`;
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}일`;
  const parts = dayFmt.formatToParts(new Date(t));
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  return `${month}월 ${day}일`;
}

const YT_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);
const YT_ID = /^[A-Za-z0-9_-]{6,20}$/;

/** 유튜브 URL에서 영상 ID를 뽑는다. 유튜브가 아니거나 ID가 없으면 null. */
export function youtubeId(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (!YT_HOSTS.has(u.hostname)) return null;
  let id: string | null = null;
  if (u.hostname === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (u.pathname === '/watch') id = u.searchParams.get('v');
  else {
    const m = u.pathname.match(/^\/(shorts|embed|live)\/([^/]+)/);
    id = m?.[2] ?? null;
  }
  return id && YT_ID.test(id) ? id : null;
}

const trim1 = (x: number) => String(Math.floor(x * 10) / 10);

/** 조회수 표기: 999, 1,234, 1.2만, 12만, 150만, 2.3억 */
export function formatCount(n: number): string {
  if (n < 10_000) return n.toLocaleString('en-US');
  if (n < 100_000_000) {
    const man = n / 10_000;
    return `${man < 10 ? trim1(man) : Math.floor(man)}만`;
  }
  const eok = n / 100_000_000;
  return `${eok < 10 ? trim1(eok) : Math.floor(eok)}억`;
}
