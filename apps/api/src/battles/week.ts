const DAY_MS = 24 * 60 * 60 * 1000;
export const WEEK_MS = 7 * DAY_MS;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 'YYYY-MM-DD'(월요일) → 그날 0시(한국 시간). */
export function kstMidnight(date: string): Date {
  return new Date(`${date}T00:00:00+09:00`);
}

/** 한국 시간 기준 ISO 주차. */
export function isoWeek(at: Date): { year: number; week: number } {
  const k = new Date(at.getTime() + KST_OFFSET_MS);
  const day = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate());
  const weekday = (new Date(day).getUTCDay() + 6) % 7; // 월=0
  const thursday = new Date(day + (3 - weekday) * DAY_MS);
  const year = thursday.getUTCFullYear();
  const week = 1 + Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / WEEK_MS);
  return { year, week };
}
