'use client';

import { BATTLE_ENTRIES_PER_USER, BATTLE_ENTRY_MAX, type CurrentBattleDto } from '@sfe/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { battleKeys, battlePostKeys } from '@/lib/battle';
import { battleSurface } from '@/lib/card';
import { BattleAdmin } from './BattleAdmin';
import { Countdown } from './Countdown';
import { Feed } from './Feed';

const topicCard = `rounded-[24px] p-5 shadow-card ${battleSurface}`;

export function BattleView({ initial }: { initial?: CurrentBattleDto }) {
  const { me, ready } = useAuth();
  const viewer = me?.id ?? 'anon';
  const q = useQuery({
    queryKey: battleKeys.current(viewer),
    queryFn: () => api.getCurrentBattle(),
    // 서버가 그린 화면(비로그인 기준)을 먼저 보여주고, 로그인했으면 바로 내 참가 수를 다시 받는다.
    initialData: initial,
    initialDataUpdatedAt: 0,
    enabled: ready || !!initial,
  });
  const data = q.data;

  return (
    <div className="px-4 py-4 sm:px-5">
      {!data ? (
        <p className="p-10 text-center text-sm text-muted">불러오는 중…</p>
      ) : !data.topic ? (
        <div className={topicCard}>
          <p className="text-[11px] font-black tracking-[0.2em]">BATTLE</p>
          <p className="mt-1 text-2xl leading-tight font-black">다음 배틀 준비 중이에요</p>
          <p className="mt-1 text-sm font-semibold">월요일 0시에 새 주제가 열려요. 그동안 지난 우승작을 구경해 보세요.</p>
        </div>
      ) : (
        <>
          <section className={topicCard} aria-labelledby="battle-title">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-black tracking-[0.2em]">WEEK {data.topic.week} BATTLE</span>
              <span className="rounded-full bg-paper/70 px-2.5 py-0.5 text-[11px] font-bold text-on-pop tabular-nums">
                <Countdown endsAt={data.topic.endsAt} />
              </span>
            </div>
            <h1 id="battle-title" className="mt-2 text-2xl leading-tight font-black tracking-tight">
              {data.topic.title}
            </h1>
            {data.topic.description && <p className="mt-1 text-sm font-semibold">{data.topic.description}</p>}
            <p className="mt-2 text-xs font-bold">좋아요 1등은 👑 왕관 일주일 · 참가작 {data.topic.entryCount}개</p>
          </section>

          <EntryBox topicId={data.topic.id} myEntryCount={data.myEntryCount} loggedIn={!!me} />

          <div className="mt-6 flex items-end justify-between">
            <h2 className="text-xl font-black tracking-tight">실시간 순위</h2>
            <Link href="/battle/winners" className="text-xs font-extrabold text-muted hover:text-ink">
              명예의 전당 →
            </Link>
          </div>
          <div className="-mx-4 sm:-mx-5">
            <Feed
              ranked
              queryKey={battlePostKeys.entries(data.topic.id, viewer)}
              fetchPage={async () => ({ items: (await api.getCurrentBattle()).entries, nextCursor: null })}
              // 서버가 그린 목록은 비로그인 기준이라, 로그인했으면 내 좋아요가 담긴 목록을 새로 받는다.
              initialPage={viewer === 'anon' ? { items: data.entries, nextCursor: null } : undefined}
              empty="아직 참가작이 없어요. 첫 드립의 주인공이 되어 보세요!"
            />
          </div>
        </>
      )}

      {data && !data.topic && (
        <Link
          href="/battle/winners"
          className="mt-4 block text-center text-sm font-extrabold underline underline-offset-2"
        >
          명예의 전당 보기 →
        </Link>
      )}

      {me?.role === 'ADMIN' && <BattleAdmin />}
    </div>
  );
}

function EntryBox({ topicId, myEntryCount, loggedIn }: { topicId: string; myEntryCount: number; loggedIn: boolean }) {
  const qc = useQueryClient();
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const left = BATTLE_ENTRIES_PER_USER - myEntryCount;

  if (!loggedIn) {
    return (
      <Link
        href={`/login?next=${encodeURIComponent('/battle')}`}
        className="mt-4 block rounded-full bg-ink py-3 text-center text-sm font-extrabold text-paper hover:opacity-85"
      >
        로그인하고 참가하기
      </Link>
    );
  }
  if (left <= 0) {
    return (
      <p className="mt-4 rounded-2xl bg-surface p-3 text-center text-sm font-semibold text-muted">
        이번 배틀 드립 {BATTLE_ENTRIES_PER_USER}개를 모두 올렸어요
      </p>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.createBattleEntry({ body: text });
      setBody('');
      await Promise.all([
        qc.invalidateQueries({ queryKey: battleKeys.all }),
        qc.invalidateQueries({ queryKey: ['posts', 'battle', topicId] }),
        qc.invalidateQueries({ queryKey: ['posts', 'feed'] }),
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : '올리지 못했어요');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-4">
      <div className="flex items-center gap-2 rounded-2xl border border-line bg-paper p-1.5 pl-3 shadow-card transition focus-within:border-accent/50 focus-within:ring-4 focus-within:ring-accent/10">
        <input
          aria-label="드립 쓰기"
          value={body}
          maxLength={BATTLE_ENTRY_MAX}
          onChange={(e) => setBody(e.target.value)}
          placeholder="드립 한 줄 쓰기…"
          className="min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none"
        />
        <button
          type="submit"
          disabled={!body.trim() || busy}
          className="rounded-full bg-ink px-4 py-1.5 text-sm font-extrabold text-paper hover:opacity-85 disabled:opacity-40"
        >
          참가
        </button>
      </div>
      <div className="mt-1 flex justify-between px-1 text-xs text-muted">
        <span className="text-danger">{error}</span>
        <span>
          <span className="font-bold text-ink">{left}개 남음</span> · {body.length}/{BATTLE_ENTRY_MAX}
        </span>
      </div>
    </form>
  );
}
