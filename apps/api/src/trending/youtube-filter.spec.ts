import type { YoutubeVideo } from './youtube.client';
import { isKorean, isShowable } from './youtube-filter';

const video = (over: Partial<YoutubeVideo> = {}): YoutubeVideo => ({
  id: 'v1',
  title: 't',
  channelTitle: 'c',
  thumbnailUrl: 'https://i.ytimg.com/vi/v1/hqdefault.jpg',
  viewCount: 10,
  publishedAt: '2026-12-20T00:00:00Z',
  ageRestricted: false,
  embeddable: true,
  regionRestriction: {},
  ...over,
});

describe('isShowable', () => {
  it('keeps a normal video', () => expect(isShowable(video())).toBe(true));
  it('drops age-restricted videos', () => expect(isShowable(video({ ageRestricted: true }))).toBe(false));
  it('drops videos that cannot be embedded', () => expect(isShowable(video({ embeddable: false }))).toBe(false));
  it('drops videos blocked in Korea', () =>
    expect(isShowable(video({ regionRestriction: { blocked: ['JP', 'KR'] } }))).toBe(false));
  it('drops videos allowed only outside Korea', () =>
    expect(isShowable(video({ regionRestriction: { allowed: ['US'] } }))).toBe(false));
  it('keeps videos whose allow-list includes Korea', () =>
    expect(isShowable(video({ regionRestriction: { allowed: ['KR', 'US'] } }))).toBe(true));
});

describe('isKorean', () => {
  it('keeps a Korean title', () => expect(isKorean(video({ title: '고양이 밈 모음' }))).toBe(true));
  it('keeps a Korean channel with an English title', () =>
    expect(isKorean(video({ title: 'funny cat', channelTitle: '냥채널' }))).toBe(true));
  it('drops an English-only video', () => expect(isKorean(video({ title: '#goviral #meme', channelTitle: 'Viral' }))).toBe(false));
  it('drops a Portuguese video', () =>
    expect(isKorean(video({ title: 'compartilha com o seu amigo', channelTitle: 'Memes BR' }))).toBe(false));
});
