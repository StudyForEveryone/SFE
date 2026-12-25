'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth';
import { Avatar } from './Avatar';
import { BottomNav } from './BottomNav';
import { PenIcon } from './icons';
import { NotificationBell } from './NotificationBell';
import { ThemeToggle } from './ThemeToggle';

export function AppShell({ children }: { children: ReactNode }) {
  const { me, ready } = useAuth();
  const pathname = usePathname();
  const tab = (href: string, label: string) => {
    const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
    return (
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`rounded-full px-3 py-1.5 text-sm font-extrabold transition ${
          active ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
        }`}
      >
        {label}
      </Link>
    );
  };
  return (
    <div className="mx-auto flex min-h-dvh max-w-[600px] flex-col">
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b-2 border-ink bg-canvas/90 px-4 backdrop-blur">
        <Link href="/" aria-label="SFE 홈" className="text-2xl font-black tracking-[-0.06em] text-ink">
          sfe<span className="text-accent">*</span>
        </Link>
        {/* 넓은 화면에서는 하단 메뉴가 숨겨지므로 위쪽에 메뉴를 둔다. */}
        <nav aria-label="주요 메뉴" className="hidden items-center gap-1 sm:flex">
          {tab('/', '홈')}
          {tab('/trending', '트렌드')}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {me && <NotificationBell />}
          <Link
            href="/write"
            className="hidden items-center gap-1 rounded-full bg-ink px-3.5 py-1.5 text-sm font-extrabold text-paper hover:opacity-85 sm:flex"
          >
            <PenIcon width={16} height={16} /> 글쓰기
          </Link>
          {!ready ? (
            <span className="h-8 w-8" />
          ) : me ? (
            <Link href={`/u/${me.handle}`} aria-label="내 프로필">
              <Avatar handle={me.handle} name={me.displayName} size={32} />
            </Link>
          ) : (
            <Link href="/login" className="rounded-full border-2 border-ink px-3.5 py-1.5 text-sm font-extrabold hover:bg-surface">
              로그인
            </Link>
          )}
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="flex justify-center gap-3 border-t border-line px-4 pt-4 pb-20 text-xs text-muted sm:pb-4">
        <Link href="/terms" className="hover:underline">
          이용약관
        </Link>
        <Link href="/privacy" className="font-semibold hover:underline">
          개인정보처리방침
        </Link>
      </footer>
      <BottomNav />
    </div>
  );
}
