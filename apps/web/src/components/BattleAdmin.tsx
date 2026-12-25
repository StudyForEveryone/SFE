'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api } from '@/lib/api';
import { battleKeys } from '@/lib/battle';
import { card } from '@/lib/card';
import { useNow } from '@/lib/use-now';

const dateFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', weekday: 'short' });
const input = 'w-full rounded-xl border-2 border-ink bg-paper px-3 py-2 text-sm outline-none focus:shadow-sticker';

/** 운영진 전용: 진행 중·예정 주제 보기, 새 주제 등록, 시작 전 주제 삭제. */
export function BattleAdmin() {
  const qc = useQueryClient();
  const topics = useQuery({ queryKey: battleKeys.topics, queryFn: () => api.getBattleTopics() });
  const [startsOn, setStartsOn] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const now = useNow();
  const refresh = () => qc.invalidateQueries({ queryKey: battleKeys.all });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createBattleTopic({ startsOn, title: title.trim(), description: description.trim() || undefined });
      setStartsOn('');
      setTitle('');
      setDescription('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : '등록하지 못했어요');
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('이 주제를 지울까요?')) return;
    try {
      await api.deleteBattleTopic(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : '지우지 못했어요');
    }
  };

  return (
    <section className={`mt-8 p-4 ${card}`} aria-labelledby="battle-admin">
      <h2 id="battle-admin" className="text-lg font-black">
        배틀 주제 관리
      </h2>
      <p className="text-xs text-muted">운영진에게만 보여요. 등록한 주제는 그 주 월요일 0시에 열려요.</p>

      <ul className="mt-3 divide-y divide-line text-sm">
        {(topics.data ?? []).map((t) => {
          const started = new Date(t.startsAt).getTime() <= now;
          return (
            <li key={t.id} className="flex items-center gap-2 py-2">
              <span className="w-16 shrink-0 text-xs font-bold text-muted">W{t.week}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{t.title}</span>
                <span className="block text-xs text-muted">
                  {dateFmt.format(new Date(t.startsAt))} 시작{started ? ' · 진행 중' : ''}
                </span>
              </span>
              {!started && (
                <button type="button" onClick={() => void remove(t.id)} className="text-xs text-muted hover:text-danger">
                  삭제
                </button>
              )}
            </li>
          );
        })}
        {topics.data?.length === 0 && <li className="py-2 text-xs text-muted">예정된 주제가 없어요.</li>}
      </ul>

      <form onSubmit={submit} className="mt-3 space-y-2">
        <label className="block text-xs font-bold">
          시작 월요일
          <input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} className={`mt-1 ${input}`} required />
        </label>
        <label className="block text-xs font-bold">
          주제
          <input value={title} maxLength={40} onChange={(e) => setTitle(e.target.value)} className={`mt-1 ${input}`} required />
        </label>
        <label className="block text-xs font-bold">
          설명 (선택)
          <input value={description} maxLength={100} onChange={(e) => setDescription(e.target.value)} className={`mt-1 ${input}`} />
        </label>
        {error && <p className="text-sm text-danger">{error}</p>}
        <button type="submit" className="w-full rounded-full bg-ink py-2.5 text-sm font-extrabold text-paper hover:opacity-85">
          주제 등록
        </button>
      </form>
    </section>
  );
}
