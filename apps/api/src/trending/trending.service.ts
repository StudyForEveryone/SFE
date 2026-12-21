import { Inject, Injectable, Logger } from '@nestjs/common';
import type { PostDto, TrendingSource, TrendingVideoDto, TrendingVideosDto } from '@sfe/shared';
import { postInclude, toPostDto, type PostRow } from '../posts/post.mapper';
import { PrismaService } from '../prisma/prisma.service';
import { isKorean, isShowable } from './youtube-filter';
import { YOUTUBE_CLIENT, type YoutubeClient, type YoutubeVideo } from './youtube.client';

const DAY_MS = 24 * 60 * 60 * 1000;
/** 마지막 등장 후 이 기간이 지난 영상은 삭제 (YouTube API 약관 30일 한도 안쪽). */
const MEME_LIMIT = 25;
const RETAIN_MS = 7 * DAY_MS;
const POSTS_WINDOW_MS = 7 * DAY_MS;
const POSTS_LIMIT = 20;

export type RefreshResult = Record<TrendingSource, 'ok' | 'failed'>;

@Injectable()
export class TrendingService {
  private readonly log = new Logger(TrendingService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(YOUTUBE_CLIENT) private readonly youtube: YoutubeClient,
  ) {}

  /** 출처별로 따로 수집한다. 한 출처가 실패해도 그 출처의 이전 목록은 그대로 남는다. */
  async refresh(now = new Date()): Promise<RefreshResult> {
    const sources: [TrendingSource, () => Promise<YoutubeVideo[]>][] = [
      // 검색은 넓게(50개) 하고 한국 밈만 25개까지 남긴다.
      ['MEME', async () => (await this.youtube.memes()).filter(isKorean).slice(0, MEME_LIMIT)],
      ['POPULAR', () => this.youtube.popular()],
    ];
    const result = {} as RefreshResult;
    for (const [source, fetchVideos] of sources) {
      try {
        const videos = dedupe((await fetchVideos()).filter(isShowable));
        await this.prisma.$transaction(
          videos.map((v, i) => {
            const data = {
              title: v.title,
              channelTitle: v.channelTitle,
              thumbnailUrl: v.thumbnailUrl,
              viewCount: BigInt(Math.max(0, Math.floor(v.viewCount))),
              publishedAt: new Date(v.publishedAt),
              rank: i + 1,
              lastSeenAt: now,
            };
            return this.prisma.trendingVideo.upsert({
              where: { source_youtubeId: { source, youtubeId: v.id } },
              create: { source, youtubeId: v.id, ...data },
              update: data,
            });
          }),
        );
        result[source] = 'ok';
      } catch (e) {
        this.log.error(`trending ${source} refresh failed: ${e instanceof Error ? e.message : String(e)}`);
        result[source] = 'failed';
      }
    }
    await this.prisma.trendingVideo.deleteMany({ where: { lastSeenAt: { lt: new Date(now.getTime() - RETAIN_MS) } } });
    return result;
  }

  /** 출처의 가장 최근 수집분. 숨긴 영상은 운영진에게만 hidden=true로 보인다. */
  async list(source: TrendingSource, isAdmin: boolean): Promise<TrendingVideosDto> {
    const latest = await this.prisma.trendingVideo.aggregate({ where: { source }, _max: { lastSeenAt: true } });
    const refreshedAt = latest._max.lastSeenAt;
    if (!refreshedAt) return { source, refreshedAt: null, items: [] };

    const rows = await this.prisma.trendingVideo.findMany({
      where: { source, lastSeenAt: refreshedAt },
      orderBy: { rank: 'asc' },
    });
    const hidden = new Set(
      (
        await this.prisma.hiddenTrendingVideo.findMany({
          where: { youtubeId: { in: rows.map((r) => r.youtubeId) } },
          select: { youtubeId: true },
        })
      ).map((h) => h.youtubeId),
    );
    const items: TrendingVideoDto[] = rows
      .map((r) => ({
        youtubeId: r.youtubeId,
        title: r.title,
        channelTitle: r.channelTitle,
        thumbnailUrl: r.thumbnailUrl,
        viewCount: Number(r.viewCount),
        publishedAt: r.publishedAt.toISOString(),
        rank: r.rank,
        hidden: hidden.has(r.youtubeId),
      }))
      .filter((v) => isAdmin || !v.hidden);
    return { source, refreshedAt: refreshedAt.toISOString(), items };
  }

  /** SFE에서 뜨는 밈: 최근 7일, 유튜브 링크가 있는 글, 좋아요 많은 순. */
  async posts(viewerId?: string): Promise<PostDto[]> {
    const rows = (await this.prisma.post.findMany({
      where: {
        deletedAt: null,
        youtubeUrl: { not: null },
        createdAt: { gte: new Date(Date.now() - POSTS_WINDOW_MS) },
      },
      orderBy: [{ likeCount: 'desc' }, { createdAt: 'desc' }, { id: 'desc' }],
      take: POSTS_LIMIT,
      include: postInclude(viewerId),
    })) as PostRow[];
    return rows.map(toPostDto);
  }

  async hide(youtubeId: string): Promise<void> {
    await this.prisma.hiddenTrendingVideo.upsert({ where: { youtubeId }, create: { youtubeId }, update: {} });
  }

  async unhide(youtubeId: string): Promise<void> {
    await this.prisma.hiddenTrendingVideo.deleteMany({ where: { youtubeId } });
  }
}

function dedupe(videos: YoutubeVideo[]): YoutubeVideo[] {
  const seen = new Set<string>();
  return videos.filter((v) => !seen.has(v.id) && !!seen.add(v.id));
}
