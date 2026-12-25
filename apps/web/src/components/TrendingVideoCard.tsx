'use client';

import type { TrendingVideoDto } from '@sfe/shared';
import { useState } from 'react';
import { card } from '@/lib/card';
import { formatCount, formatRelative } from '@/lib/format';
import { YoutubeEmbed } from './YoutubeEmbed';

export function TrendingVideoCard({
  video,
  isAdmin,
  onHide,
  onUnhide,
}: {
  video: TrendingVideoDto;
  isAdmin: boolean;
  onHide: (youtubeId: string) => void;
  onUnhide: (youtubeId: string) => void;
}) {
  const [playing, setPlaying] = useState(false);

  return (
    <article className={`p-2 ${card} ${video.hidden ? 'opacity-50' : ''}`}>
      {playing ? (
        <div className="[&>div]:mt-0 [&>div]:rounded-xl">
          <YoutubeEmbed url={`https://youtu.be/${video.youtubeId}`} autoplay />
        </div>
      ) : (
        <button
          type="button"
          aria-label={`${video.title} 재생`}
          onClick={() => setPlaying(true)}
          className="group relative block aspect-video w-full overflow-hidden rounded-xl bg-black"
        >
          {/* 유튜브가 제공하는 썸네일 주소를 그대로 쓴다 (저장·재가공하지 않음). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={video.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
          <span className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-black/60 text-2xl text-on-accent transition group-hover:bg-black/80">
            ▶
          </span>
        </button>
      )}
      <div className="mt-2 flex items-start gap-2 px-2 pb-1">
        <span className="w-7 shrink-0 text-center text-xl leading-none font-black text-ink">{video.rank}</span>
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-[15px] leading-snug font-extrabold">{video.title}</h3>
          <p className="mt-0.5 text-xs text-muted">
            <span>{video.channelTitle}</span> · 조회수 {formatCount(video.viewCount)}회 ·{' '}
            <time dateTime={video.publishedAt} suppressHydrationWarning>
              {formatRelative(video.publishedAt)}
            </time>
          </p>
        </div>
        {isAdmin &&
          (video.hidden ? (
            <div className="flex shrink-0 items-center gap-1">
              <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted">숨김</span>
              <button
                type="button"
                onClick={() => onUnhide(video.youtubeId)}
                className="rounded-full border border-line px-2.5 py-1 text-xs hover:bg-surface"
              >
                숨김 해제
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onHide(video.youtubeId)}
              className="shrink-0 rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:bg-surface hover:text-danger"
            >
              숨기기
            </button>
          ))}
      </div>
    </article>
  );
}
