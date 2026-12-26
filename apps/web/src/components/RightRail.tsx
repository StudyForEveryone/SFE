'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api } from '@/lib/api';
import { deadlineLabel } from '@/lib/battle';
import { useNow } from '@/lib/use-now';

const MEDALS = ['🥇', '🥈', '🥉'];
const panel = 'block rounded-[20px] border-2 border-ink p-4 shadow-sticker transition hover:shadow-sticker-hover';

/** 넓은 화면(1024px 이상) 오른쪽: 이번 주 배틀과 지금 뜨는 밈. 스크롤해도 붙어 있다. */
export function RightRail() {
  const now = useNow();
  const battle = useQuery({ queryKey: ['battle', 'teaser'], queryFn: () => api.getCurrentBattle() });
  const trending = useQuery({ queryKey: ['trending', 'videos', 'MEME'], queryFn: () => api.getTrendingVideos('MEME') });
  const topic = battle.data?.topic ?? null;
  const top = (battle.data?.entries ?? []).slice(0, 3);
  const memes = (trending.data?.items ?? []).slice(0, 5);

  return (
    <aside aria-label="이번 주 배틀과 트렌드" className="sticky top-0 hidden h-dvh w-[300px] shrink-0 flex-col gap-5 overflow-y-auto border-l-2 border-ink px-5 py-6 lg:flex 2xl:w-[360px] 2xl:px-7">
      {topic ? (
        <Link href="/battle" className={`${panel} bg-pop-yellow text-on-pop`}>
          <span className="flex items-center justify-between text-[10px] font-black tracking-[0.2em]">
            <span>BATTLE · WEEK {topic.week}</span>
            <span className="tracking-normal" suppressHydrationWarning>
              {deadlineLabel(new Date(topic.endsAt).getTime() - now)}
            </span>
          </span>
          <span className="mt-1 block text-lg leading-tight font-black">{topic.title} ⚔️</span>
          {top.length > 0 ? (
            <ol className="mt-3 space-y-1.5 text-[13px] font-bold">
              {top.map((p, i) => (
                <li key={p.id} className="flex gap-1.5">
                  <span aria-hidden>{MEDALS[i]}</span>
                  <span className="line-clamp-1">{p.body}</span>
                </li>
              ))}
            </ol>
          ) : (
            <span className="mt-3 block text-[13px] font-bold">첫 드립의 주인공이 되어 보세요!</span>
          )}
          <span className="mt-3 block text-xs font-extrabold">참가하기 · {topic.entryCount}개 →</span>
        </Link>
      ) : !battle.isSuccess ? (
        // 불러오는 중이거나 실패: 배틀이 있다/없다 단정하지 않는다.
        <Link href="/battle" className={`${panel} bg-pop-yellow text-on-pop`}>
          <span className="text-[10px] font-black tracking-[0.2em]">BATTLE</span>
          <span className="mt-1 block text-lg leading-tight font-black">밈 배틀 ⚔️</span>
          <span className="mt-2 block text-xs font-extrabold">보러 가기 →</span>
        </Link>
      ) : (
        <Link href="/battle" className={`${panel} bg-pop-yellow text-on-pop`}>
          <span className="text-[10px] font-black tracking-[0.2em]">BATTLE</span>
          <span className="mt-1 block text-lg leading-tight font-black">다음 배틀 준비 중 ⚔️</span>
          <span className="mt-2 block text-xs font-extrabold">명예의 전당 보기 →</span>
        </Link>
      )}

      {memes.length > 0 && (
        <Link href="/trending" className={`${panel} bg-ink text-paper shadow-[4px_4px_0_var(--color-accent)] hover:shadow-[6px_6px_0_var(--color-accent)]`}>
          <span className="text-[10px] font-black tracking-[0.2em] text-accent">TRENDING</span>
          <span className="mt-1 block text-lg leading-tight font-black">지금 뜨는 밈 🔥</span>
          <ol className="mt-3 space-y-1.5 text-[13px]">
            {memes.map((v, i) => (
              <li key={v.youtubeId} className="flex gap-2">
                <span className="w-3 shrink-0 font-black text-accent">{i + 1}</span>
                <span className="line-clamp-1 opacity-90">{v.title}</span>
              </li>
            ))}
          </ol>
        </Link>
      )}

      <footer className="flex flex-wrap gap-x-3 px-1 text-xs text-muted">
        <Link href="/terms" className="hover:underline">
          이용약관
        </Link>
        <Link href="/privacy" className="font-semibold hover:underline">
          개인정보처리방침
        </Link>
      </footer>
    </aside>
  );
}
