import { z } from 'zod';

export const TrendingSource = z.enum(['MEME', 'POPULAR']);
export type TrendingSource = z.infer<typeof TrendingSource>;

export const TrendingVideosQuery = z.object({ source: TrendingSource.default('MEME') });
export type TrendingVideosQuery = z.infer<typeof TrendingVideosQuery>;

export interface TrendingVideoDto {
  youtubeId: string;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  viewCount: number;
  publishedAt: string;
  rank: number;
  /** 운영진에게만 true가 보일 수 있다 (일반 사용자 목록에는 숨긴 영상이 없다). */
  hidden: boolean;
}

export interface TrendingVideosDto {
  source: TrendingSource;
  /** 이 출처의 가장 최근 수집 시각. 아직 수집 전이면 null. */
  refreshedAt: string | null;
  items: TrendingVideoDto[];
}
