import { Injectable } from '@nestjs/common';
import { config } from '../config';

export interface YoutubeVideo {
  id: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  viewCount: number;
  publishedAt: string;
  ageRestricted: boolean;
  embeddable: boolean;
  regionRestriction: { blocked?: string[]; allowed?: string[] };
}

/** 수집 대상 목록. 테스트에서는 가짜로 바꿔 끼운다. */
export interface YoutubeClient {
  popular(): Promise<YoutubeVideo[]>;
  memes(): Promise<YoutubeVideo[]>;
}

export const YOUTUBE_CLIENT = Symbol('YOUTUBE_CLIENT');

/* eslint-disable @typescript-eslint/no-explicit-any -- YouTube 응답 JSON을 좁히는 경계 */
export function toYoutubeVideo(item: any): YoutubeVideo {
  const s = item.snippet ?? {};
  const t = s.thumbnails ?? {};
  const region = item.contentDetails?.regionRestriction ?? {};
  return {
    id: String(item.id),
    title: String(s.title ?? ''),
    channelTitle: String(s.channelTitle ?? ''),
    thumbnailUrl: String((t.high ?? t.medium ?? t.default)?.url ?? ''),
    viewCount: Number(item.statistics?.viewCount ?? 0) || 0,
    publishedAt: String(s.publishedAt ?? ''),
    ageRestricted: item.contentDetails?.contentRating?.ytRating === 'ytAgeRestricted',
    embeddable: item.status?.embeddable !== false,
    regionRestriction: {
      ...(region.blocked ? { blocked: region.blocked as string[] } : {}),
      ...(region.allowed ? { allowed: region.allowed as string[] } : {}),
    },
  };
}
/* eslint-enable @typescript-eslint/no-explicit-any */

const BASE = 'https://www.googleapis.com/youtube/v3';
const DETAIL_PARTS = 'snippet,statistics,contentDetails,status';
const DAY_MS = 24 * 60 * 60 * 1000;

/** YouTube Data API v3 (API 키). 인기 50개 ≈ 1 unit, 밈 검색 25개 + 상세 ≈ 101 unit. */
@Injectable()
export class YoutubeDataApiClient implements YoutubeClient {
  async popular(): Promise<YoutubeVideo[]> {
    const data = await this.get('videos', {
      part: DETAIL_PARTS,
      chart: 'mostPopular',
      regionCode: 'KR',
      maxResults: '50',
    });
    return (data.items ?? []).map(toYoutubeVideo);
  }

  async memes(): Promise<YoutubeVideo[]> {
    const search = await this.get('search', {
      part: 'id',
      q: '밈|짤',
      type: 'video',
      videoDuration: 'short',
      regionCode: 'KR',
      relevanceLanguage: 'ko',
      safeSearch: 'strict',
      order: 'viewCount',
      publishedAfter: new Date(Date.now() - 7 * DAY_MS).toISOString(),
      maxResults: '50',
    });
    const ids: string[] = (search.items ?? []).map((i: { id?: { videoId?: string } }) => i.id?.videoId).filter(Boolean);
    if (ids.length === 0) return [];
    const detail = await this.get('videos', { part: DETAIL_PARTS, id: ids.join(',') });
    const byId = new Map<string, YoutubeVideo>(
      (detail.items ?? []).map((i: unknown) => {
        const v = toYoutubeVideo(i);
        return [v.id, v];
      }),
    );
    // 검색 순위(조회수 순)를 유지한다.
    return ids.map((id) => byId.get(id)).filter((v): v is YoutubeVideo => !!v);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async get(path: string, params: Record<string, string>): Promise<any> {
    const key = config.youtubeApiKey;
    if (!key) throw new Error('YOUTUBE_API_KEY is not set');
    const url = `${BASE}/${path}?${new URLSearchParams({ ...params, key })}`;
    const res = await fetch(url);
    // 키가 URL에 있으므로 에러 메시지에 URL을 넣지 않는다.
    if (!res.ok) throw new Error(`YouTube ${path} failed: ${res.status}`);
    return res.json();
  }
}
