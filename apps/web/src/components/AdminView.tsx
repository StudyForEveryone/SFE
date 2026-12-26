'use client';

import type { AdminStatsDto, AdminUserSort } from '@sfe/shared';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { card, field } from '@/lib/card';
import { postKeys } from '@/lib/post-cache';
import { Avatar } from './Avatar';
import { Feed } from './Feed';

const num = new Intl.NumberFormat('ko-KR');
const joinedFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: '2-digit', month: 'numeric', day: 'numeric' });
const PROVIDER: Record<string, string> = { GOOGLE: '구글', KAKAO: '카카오', DEV: '개발용' };
const tile = `p-4 ${card}`;

/** 운영자 화면: 숫자 4칸 → 회원 목록 → 바로가기 → 최근 글. 운영진만. */
export function AdminView() {
  const { me, ready } = useAuth();
  const isAdmin = me?.role === 'ADMIN';

  if (!ready) return <p className="p-10 text-center text-sm text-muted">불러오는 중…</p>;
  if (!isAdmin) return <p className="p-10 text-center text-sm text-muted">운영진만 볼 수 있어요</p>;
  return (
    <div className="flex flex-col gap-4 px-3 py-4 sm:px-4">
      <h1 className="px-1 text-2xl font-extrabold tracking-tight">
        운영 <span className="text-sm font-semibold text-muted">· 운영진에게만 보여요</span>
      </h1>
      <Stats />
      <Members />
      <section className={`p-5 ${card}`} aria-labelledby="admin-shortcuts">
        <h2 id="admin-shortcuts" className="font-extrabold">
          바로가기
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Link href="/battle" className="rounded-2xl bg-surface px-4 py-3 text-sm font-bold hover:bg-line">
            ⚔️ 배틀 주제 관리 →
          </Link>
          <Link href="/trending" className="rounded-2xl bg-surface px-4 py-3 text-sm font-bold hover:bg-line">
            ↗ 트렌드 영상 숨기기 →
          </Link>
        </div>
      </section>
      <section aria-labelledby="admin-recent">
        <h2 id="admin-recent" className="px-1 font-extrabold">
          최근 글
        </h2>
        <div className="-mx-3 sm:-mx-4">
          <Feed queryKey={postKeys.feed(me!.id)} fetchPage={(cursor) => api.getFeed({ cursor })} />
        </div>
      </section>
    </div>
  );
}

function Stats() {
  const q = useQuery({ queryKey: ['admin', 'stats'], queryFn: () => api.getAdminStats() });
  const s = q.data;
  if (!s) {
    return <div className="grid h-[212px] grid-cols-2 gap-3" aria-busy="true" />;
  }
  const delta = s.postsPrev7Days > 0 ? Math.round(((s.postsLast7Days - s.postsPrev7Days) / s.postsPrev7Days) * 100) : null;
  return (
    <div className="grid grid-cols-2 gap-3">
      <Tile label="전체 회원" value={s.totalUsers} note={`오늘 +${num.format(s.newUsersToday)}`} />
      <Tile
        label="최근 7일 새 글"
        value={s.postsLast7Days}
        note={delta === null ? '이전 7일 글 없음' : `이전 7일보다 ${delta >= 0 ? '+' : ''}${delta}%`}
      />
      <Tile
        label="오늘 좋아요·댓글"
        value={s.likesToday + s.commentsToday}
        note={`좋아요 ${num.format(s.likesToday)} · 댓글 ${num.format(s.commentsToday)}`}
      />
      <SignupChart days={s.signupsLast7Days} />
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div role="group" aria-label={label} className={tile}>
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className="mt-1 text-[26px] leading-tight font-extrabold tracking-tight tabular-nums">{num.format(value)}</p>
      <p className="mt-0.5 text-xs font-semibold text-muted">{note}</p>
    </div>
  );
}

/** 막대 7개 (한 가지 색). 마우스를 올리면 날짜·수, 스크린리더에는 같은 문장 목록. */
function SignupChart({ days }: { days: AdminStatsDto['signupsLast7Days'] }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  const label = (date: string, count: number) => {
    const [, m, d] = date.split('-').map(Number);
    return `${m}월 ${d}일 ${count}명`;
  };
  const weekday = (date: string) => '일월화수목금토'[new Date(`${date}T00:00:00Z`).getUTCDay()];
  return (
    <div role="group" aria-label="최근 7일 가입" className={tile}>
      <p className="text-xs font-semibold text-muted">최근 7일 가입</p>
      <ul className="mt-2 flex h-[70px] items-end gap-0.5">
        {days.map((d) => (
          <li key={d.date} className="group relative flex h-full flex-1 flex-col justify-end">
            {/* 평소엔 스크린리더용, 마우스를 올리면 말풍선으로 보인다 */}
            <span className="pointer-events-none sr-only rounded-lg bg-ink px-2 py-1 text-[11px] font-bold whitespace-nowrap text-paper group-hover:not-sr-only group-hover:absolute group-hover:-top-7 group-hover:left-1/2 group-hover:-translate-x-1/2">
              {label(d.date, d.count)}
            </span>
            <span
              aria-hidden
              className="block rounded-t-[4px] bg-accent transition-opacity group-hover:opacity-80"
              style={{ height: `${Math.max(2, (d.count / max) * 100)}%` }}
            />
          </li>
        ))}
      </ul>
      <div aria-hidden className="mt-1 flex gap-0.5 text-center text-[10px] text-muted">
        {days.map((d) => (
          <span key={d.date} className="flex-1">
            {weekday(d.date)}
          </span>
        ))}
      </div>
    </div>
  );
}

function Members() {
  const [sort, setSort] = useState<AdminUserSort>('recent');
  const [text, setText] = useState('');
  const [q, setQ] = useState<string | undefined>(undefined);
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim() || undefined), 250);
    return () => clearTimeout(t);
  }, [text]);

  const list = useInfiniteQuery({
    queryKey: ['admin', 'users', sort, q ?? ''],
    queryFn: ({ pageParam }) => api.getAdminUsers({ sort, q, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
  const users = list.data?.pages.flatMap((p) => p.items) ?? [];

  const segment = (value: AdminUserSort, name: string) => (
    <button
      type="button"
      aria-pressed={sort === value}
      onClick={() => setSort(value)}
      className={`rounded-full px-3 py-1 text-xs font-bold transition ${sort === value ? 'bg-paper text-ink shadow-card' : 'text-muted hover:text-ink'}`}
    >
      {name}
    </button>
  );

  return (
    <section className={`p-5 ${card}`} aria-labelledby="admin-members">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="admin-members" className="mr-1 font-extrabold">
          회원
        </h2>
        <div className="flex rounded-full bg-surface p-0.5">
          {segment('recent', '최근 가입')}
          {segment('posts', '글 많은 순')}
        </div>
        <input
          type="search"
          aria-label="회원 검색"
          placeholder="아이디·이름 검색"
          value={text}
          maxLength={30}
          onChange={(e) => setText(e.target.value)}
          className={`ml-auto w-full px-3.5 py-1.5 text-sm sm:w-48 ${field}`}
        />
      </div>

      <ul className="mt-3 divide-y divide-line">
        {users.map((u) => (
          <li key={u.handle}>
            <Link href={`/u/${u.handle}`} className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-surface">
              <Avatar handle={u.handle} name={u.displayName} size={34} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-sm font-bold">
                  <span className="truncate">{u.displayName}</span>
                  {u.crowned && <span aria-label="주간 밈 배틀 우승자">👑</span>}
                  {u.role === 'ADMIN' && (
                    <span className="rounded-full bg-surface px-1.5 py-0.5 text-[10px] font-bold text-muted">운영진</span>
                  )}
                </span>
                <span className="block truncate text-xs text-muted">@{u.handle}</span>
              </span>
              <span className="hidden w-14 text-xs text-muted sm:block">{PROVIDER[u.provider] ?? u.provider}</span>
              <span className="w-20 text-xs text-muted">{joinedFmt.format(new Date(u.createdAt))}</span>
              <span className="w-12 text-right text-sm font-bold tabular-nums">
                {num.format(u.postCount)}
                <span className="ml-0.5 text-[10px] font-semibold text-muted">글</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {list.isPending && <p className="py-6 text-center text-sm text-muted">불러오는 중…</p>}
      {list.isError && <p className="py-6 text-center text-sm text-muted">불러오지 못했어요.</p>}
      {list.isSuccess && users.length === 0 && <p className="py-6 text-center text-sm text-muted">찾는 회원이 없어요.</p>}
      {list.hasNextPage && (
        <button
          type="button"
          disabled={list.isFetchingNextPage}
          onClick={() => void list.fetchNextPage()}
          className="mt-3 w-full rounded-full bg-surface py-2 text-sm font-bold text-muted hover:text-ink disabled:opacity-60"
        >
          더 보기
        </button>
      )}
    </section>
  );
}
