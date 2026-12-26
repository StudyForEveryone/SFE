'use client';

import type { PostDto, TrendingSource, TrendingVideosDto } from '@sfe/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cardList } from '@/lib/card';
import { Feed } from './Feed';
import { TrendingVideoCard } from './TrendingVideoCard';

const TABS: { source: TrendingSource; label: string }[] = [
  { source: 'MEME', label: '밈' },
  { source: 'POPULAR', label: '인기' },
];

export function TrendingView({
  initialVideos,
  initialPosts,
}: {
  initialVideos?: TrendingVideosDto;
  initialPosts?: PostDto[];
}) {
  const { me, ready } = useAuth();
  const viewer = me?.id ?? 'anon';
  const isAdmin = me?.role === 'ADMIN';
  const [source, setSource] = useState<TrendingSource>('MEME');
  const qc = useQueryClient();

  const videosKey = ['trending', 'videos', source, viewer] as const;
  const videos = useQuery({
    queryKey: videosKey,
    queryFn: () => api.getTrendingVideos(source),
    // 서버에서 그린 첫 목록(밈, 비로그인 기준)은 비로그인일 때만 그대로 쓴다.
    initialData: source === 'MEME' && viewer === 'anon' ? initialVideos : undefined,
    enabled: ready || (source === 'MEME' && !!initialVideos),
  });

  const toggleHidden = async (youtubeId: string, hide: boolean) => {
    await (hide ? api.hideTrendingVideo(youtubeId) : api.unhideTrendingVideo(youtubeId));
    await qc.invalidateQueries({ queryKey: ['trending', 'videos'] });
  };

  return (
    <>
      <section aria-labelledby="trending-videos">
        {/* 넓은 화면에는 상단 헤더가 없어서 맨 위에 붙인다. */}
        <div className="sticky top-14 z-10 md:top-0 border-b-2 border-ink bg-canvas/90 backdrop-blur">
          <h2 id="trending-videos" className="px-4 pt-3 text-2xl font-black tracking-tight">
            지금 뜨는 영상
          </h2>
          <div role="tablist" aria-label="영상 종류" className="flex gap-2 px-4 py-2">
            {TABS.map((t) => (
              <button
                key={t.source}
                type="button"
                role="tab"
                aria-selected={source === t.source}
                onClick={() => setSource(t.source)}
                className={`rounded-full border-2 px-4 py-1.5 text-sm font-extrabold transition ${
                  source === t.source
                    ? 'border-ink bg-ink text-paper'
                    : 'border-ink bg-paper text-ink hover:bg-surface'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div role="tabpanel" className={cardList}>
          {videos.isPending ? (
            <div className="p-10 text-center text-sm text-muted">불러오는 중…</div>
          ) : videos.isError ? (
            <div className="p-10 text-center text-sm text-muted">
              불러오지 못했어요.{' '}
              <button className="font-semibold text-ink underline underline-offset-2" onClick={() => videos.refetch()}>
                다시 시도
              </button>
            </div>
          ) : videos.data.items.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted">아직 모은 영상이 없어요</div>
          ) : (
            videos.data.items.map((v) => (
              <TrendingVideoCard
                key={v.youtubeId}
                video={v}
                isAdmin={isAdmin}
                onHide={(id) => void toggleHidden(id, true)}
                onUnhide={(id) => void toggleHidden(id, false)}
              />
            ))
          )}
        </div>

        <p className="px-4 py-3 text-xs text-muted">
          영상 정보 YouTube 제공 ·{' '}
          <a href="https://www.youtube.com/t/terms" target="_blank" rel="noreferrer" className="underline">
            YouTube 서비스 약관
          </a>
        </p>
      </section>

      <section aria-labelledby="sfe-memes" className="border-t-2 border-ink">
        <h2 id="sfe-memes" className="px-4 pt-5 pb-1 text-2xl font-black tracking-tight">
          SFE에서 뜨는 밈
        </h2>
        <p className="px-4 text-xs text-muted">최근 7일 동안 좋아요를 많이 받은 영상 글</p>
        <Feed
          queryKey={['posts', 'trending', viewer]}
          fetchPage={async () => ({ items: await api.getTrendingPosts(), nextCursor: null })}
          initialPage={viewer === 'anon' && initialPosts ? { items: initialPosts, nextCursor: null } : undefined}
          enabled={ready || !!initialPosts}
          empty={
            <>
              유튜브 링크를 넣어 밈을 공유해 보세요.{' '}
              <Link href="/write" className="font-semibold text-ink underline underline-offset-2">
                글쓰기
              </Link>
            </>
          }
        />
      </section>
    </>
  );
}
