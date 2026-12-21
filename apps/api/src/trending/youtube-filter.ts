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

const HANGUL = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;

/** 밈 탭은 한국 밈 위주: 제목이나 채널 이름에 한글이 있어야 한다. */
export function isKorean(v: YoutubeVideo): boolean {
  return HANGUL.test(v.title) || HANGUL.test(v.channelTitle);
}
