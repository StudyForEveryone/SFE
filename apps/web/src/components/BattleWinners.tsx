'use client';

import type { BattleWinnerDto } from '@sfe/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { battlePostKeys } from '@/lib/battle';
import { Feed } from './Feed';

/** 명예의 전당: 지난 배틀 우승작, 최근 순. */
export function BattleWinners({ initial }: { initial?: BattleWinnerDto[] }) {
  const { me, ready } = useAuth();
  const viewer = me?.id ?? 'anon';
  // 우승작 → 주제 머리말을 찾기 위한 목록
  const winners = useQuery({
    queryKey: ['battle', 'winners', viewer],
    queryFn: () => api.getBattleWinners(),
    initialData: initial,
    enabled: ready || !!initial,
  });
  const topicByPost = new Map((winners.data ?? []).filter((w) => w.post).map((w) => [w.post!.id, w.topic]));

  return (
    <>
      <h1 className="px-4 pt-4 pb-1 text-2xl font-black tracking-tight">명예의 전당 👑</h1>
      <p className="px-4 text-xs text-muted">지난 주간 밈 배틀 우승작</p>
      <Feed
        queryKey={battlePostKeys.winners(viewer)}
        fetchPage={async () => ({
          items: (await api.getBattleWinners()).flatMap((w) => (w.post ? [w.post] : [])),
          nextCursor: null,
        })}
        initialPage={
          viewer === 'anon' && initial ? { items: initial.flatMap((w) => (w.post ? [w.post] : [])), nextCursor: null } : undefined
        }
        enabled={ready || !!initial}
        empty="아직 우승작이 없어요. 첫 배틀이 끝나면 여기에 올라와요."
        itemHeader={(post) => {
          const t = topicByPost.get(post.id);
          return t ? (
            <p className="mb-1.5 px-1 text-xs font-black">
              WEEK {t.week} · {t.title}
            </p>
          ) : null;
        }}
      />
    </>
  );
}
