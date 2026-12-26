'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth';
import { useBareScreen } from '@/lib/entry';
import { Avatar } from './Avatar';
import { BottomNav } from './BottomNav';
import { NotificationBell } from './NotificationBell';
import { RightRail } from './RightRail';
import { SideNav } from './SideNav';
import { ThemeToggle } from './ThemeToggle';

/**
 * 폭에 따라 바뀌는 틀.
 * - 768px 미만: 상단 헤더 + 하단 탭 (모바일)
 * - 768px 이상: 왼쪽 메뉴 + 가운데 피드, 1024px부터 오른쪽 배틀·트렌드 패널
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { me, ready } = useAuth();
  // 로그인 화면은 메뉴 없이 화면 전체를 쓴다.
  if (useBareScreen()) return <main>{children}</main>;
  return (
    // 왼쪽 메뉴는 화면 왼쪽 끝, 오른쪽 패널은 오른쪽 끝. 피드는 그 사이 가운데에 두고 남는 폭을 양옆에 고르게 나눈다.
    <div className="flex min-h-dvh">
      <SideNav />
      <div className="flex min-w-0 flex-1 justify-center md:px-6 xl:px-10">
        <div className="flex min-h-dvh w-full max-w-[600px] min-w-0 flex-col 2xl:max-w-[680px]">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-canvas/80 px-4 backdrop-blur-xl md:hidden">
            <Link
              href="/"
              aria-label="SFE 홈"
              className="text-2xl font-black tracking-[-0.06em] text-ink"
            >
              sfe<span className="text-accent">*</span>
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              {me && <NotificationBell />}
              {!ready ? (
                <span className="h-8 w-8" />
              ) : me ? (
                <Link href={`/u/${me.handle}`} aria-label="내 프로필">
                  <Avatar handle={me.handle} name={me.displayName} size={32} />
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="rounded-full bg-ink px-3.5 py-1.5 text-sm font-bold text-paper hover:opacity-85"
                >
                  로그인
                </Link>
              )}
            </div>
          </header>
          <main className="flex-1">{children}</main>
          {/* 1024px부터는 오른쪽 패널 아래에 같은 링크가 있다. */}
          <footer className="flex justify-center gap-3 border-t border-line px-4 pt-4 pb-20 text-xs text-muted md:pb-4 lg:hidden">
            <Link href="/terms" className="hover:underline">
              이용약관
            </Link>
            <Link href="/privacy" className="font-semibold hover:underline">
              개인정보처리방침
            </Link>
          </footer>
        </div>
      </div>
      <RightRail />
      <BottomNav />
    </div>
  );
}
