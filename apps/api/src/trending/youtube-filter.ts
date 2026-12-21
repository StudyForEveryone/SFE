import type { YoutubeVideo } from './youtube.client';

const REGION = 'KR';

/** 연령 제한·외부 재생 불가·한국 차단 영상은 저장하지 않는다. */
export function isShowable(v: YoutubeVideo): boolean {
  if (v.ageRestricted || !v.embeddable) return false;
  const { blocked, allowed } = v.regionRestriction;
  if (blocked?.includes(REGION)) return false;
  if (allowed && !allowed.includes(REGION)) return false;
  return true;
}
