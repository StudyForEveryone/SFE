'use client';

import type { CurrentBattleDto, Page, PostDto } from '@sfe/shared';
import { useEntry } from '@/lib/entry';
import { BrandIcon } from './BrandIcon';
import { HomeFeed } from './HomeFeed';
import { HomeStickers } from './HomeStickers';
import { LoginScreen } from './LoginScreen';

/** 첫 화면: 로그인한 사람은 피드, 처음 온 사람은 로그인 화면 (인스타그램·X처럼). */
export function HomeGate({ initialPage, battle }: { initialPage?: Page<PostDto>; battle?: CurrentBattleDto }) {
  const entry = useEntry();
  if (entry === 'guest') return <LoginScreen />;
  if (entry === 'unknown') {
    return (
      <div className="flex min-h-dvh items-center justify-center" aria-busy="true">
        <BrandIcon size={64} label="SFE 불러오는 중" className="motion-safe:animate-pulse" />
      </div>
    );
  }
  return (
    <>
      <HomeStickers battle={battle} />
      <HomeFeed initialPage={initialPage} />
    </>
  );
}
