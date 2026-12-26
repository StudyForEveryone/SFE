'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentType, SVGProps } from 'react';
import { useAuth } from '@/lib/auth';
import { unreadBadge, unreadLabel, useUnreadCount } from '@/lib/use-unread-count';
import { Avatar } from './Avatar';
import { BrandIcon } from './BrandIcon';
import { BellIcon, BookmarkIcon, HomeIcon, PenIcon, ShieldIcon, SwordsIcon, TrendIcon, UserIcon } from './icons';
import { ThemeToggle } from './ThemeToggle';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/**
 * 넓은 화면(768px 이상)의 왼쪽 메뉴. 768–1279px는 아이콘만, 1280px부터 글자까지.
 * 모바일에서는 하단 탭(BottomNav)이 대신한다.
 */
export function SideNav() {
  const pathname = usePathname();
  const { me } = useAuth();
  const unread = useUnreadCount();
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  const item = (href: string, label: string, Icon: Icon, opts: { name?: string; badge?: number; avatar?: boolean } = {}) => {
    const active = isActive(href);
    return (
      <Link
        key={label}
        href={href}
        aria-label={opts.name ?? label}
        title={label}
        aria-current={active ? 'page' : undefined}
        className={`group flex items-center gap-4 rounded-full p-3 text-[15px] transition xl:px-4 ${
          active ? 'bg-paper font-bold text-ink shadow-card' : 'font-semibold text-muted hover:bg-paper/60 hover:text-ink'
        }`}
      >
        <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
          {opts.avatar && me ? <Avatar handle={me.handle} name={me.displayName} size={26} /> : <Icon width={24} height={24} />}
          {!!opts.badge && (
            <span className="absolute -top-1.5 -right-2 min-w-[18px] rounded-full bg-accent px-1 text-center text-[10px] leading-[18px] font-bold text-on-accent ring-2 ring-canvas">
              {unreadBadge(opts.badge)}
            </span>
          )}
        </span>
        <span className="hidden xl:inline">{label}</span>
      </Link>
    );
  };

  return (
    <aside className="sticky top-0 hidden h-dvh w-[72px] shrink-0 flex-col px-2 py-6 md:flex xl:w-[248px] xl:px-4 2xl:w-[288px] 2xl:px-6">
      <nav aria-label="주요 메뉴" className="flex flex-col gap-1">
        <Link
          href="/"
          aria-label="SFE 홈"
          className="mb-3 px-3 text-[26px] leading-none font-black tracking-[-0.06em] text-ink xl:px-4 xl:text-[28px]"
        >
          <BrandIcon size={40} label={null} className="xl:hidden" />
          <span className="hidden xl:inline">
            sfe<span className="text-accent">*</span>
          </span>
        </Link>
        {item('/', '홈', HomeIcon)}
        {item('/trending', '트렌드', TrendIcon)}
        {item('/battle', '밈 배틀', SwordsIcon)}
        {me && item('/notifications', '알림', BellIcon, { name: unreadLabel(unread), badge: unread })}
        {me && item('/me/bookmarks', '저장', BookmarkIcon)}
        {me ? item(`/u/${me.handle}`, '프로필', UserIcon, { avatar: true }) : item('/login', '로그인', UserIcon)}
        {me?.role === 'ADMIN' && item('/admin', '운영', ShieldIcon)}
        <Link
          href="/write"
          aria-label="글쓰기"
          title="글쓰기"
          className="mt-4 flex items-center justify-center gap-2 rounded-full bg-linear-135 from-accent to-accent-2 p-3 text-[15px] font-bold text-on-accent shadow-card transition hover:shadow-card-hover motion-safe:active:scale-[0.98]"
        >
          <PenIcon width={20} height={20} />
          <span className="hidden xl:inline">글쓰기</span>
        </Link>
      </nav>
      <div className="mt-auto flex justify-center xl:justify-start xl:px-2">
        <ThemeToggle />
      </div>
    </aside>
  );
}
