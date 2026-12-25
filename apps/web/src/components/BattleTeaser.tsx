'use client';

import type { CurrentBattleDto } from '@sfe/shared';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { api } from '@/lib/api';
import { deadlineLabel } from '@/lib/battle';
import { useNow } from '@/lib/use-now';

const sticker =
  'flex min-h-[112px] rotate-1 flex-col rounded-[20px] border-2 border-ink bg-pop-yellow p-3.5 text-on-pop shadow-sticker transition-[translate,rotate,box-shadow] duration-150 ease-out hover:shadow-sticker-hover motion-safe:hover:-translate-y-0.5 motion-safe:hover:rotate-0';

/** 홈 맨 위 오른쪽: 이번 주 밈 배틀 입구. */
export function BattleTeaser({ initial }: { initial?: CurrentBattleDto }) {
  const q = useQuery({
    queryKey: ['battle', 'teaser'],
    queryFn: () => api.getCurrentBattle(),
    initialData: initial,
  });
  const topic = q.data?.topic ?? null;
  const now = useNow();

  if (!topic) {
    return (
      <Link href="/battle" className={sticker}>
        <span className="text-[10px] font-black tracking-[0.2em]">BATTLE</span>
        <span className="mt-1 text-[17px] leading-tight font-black">다음 배틀 준비 중 ⚔️</span>
        <span className="mt-auto pt-2 text-[11px] font-extrabold">지난 우승작 보기 →</span>
      </Link>
    );
  }
  return (
    <Link href="/battle" className={sticker}>
      <span className="text-[10px] font-black tracking-[0.2em]">BATTLE</span>
      <span className="mt-1 line-clamp-2 text-[17px] leading-tight font-black">{topic.title} ⚔️</span>
      <span className="mt-auto pt-2 text-[11px] font-extrabold" suppressHydrationWarning>
        {deadlineLabel(new Date(topic.endsAt).getTime() - now)} · {topic.entryCount}개 →
      </span>
    </Link>
  );
}
