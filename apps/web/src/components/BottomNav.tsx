'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { BookmarkIcon, HomeIcon, PenIcon, TrendIcon, UserIcon } from './icons';

export function BottomNav() {
  const pathname = usePathname();
  const { me } = useAuth();
  const items = [
    { href: '/', label: '홈', Icon: HomeIcon },
    { href: '/trending', label: '트렌드', Icon: TrendIcon },
    { href: '/write', label: '글쓰기', Icon: PenIcon },
    { href: '/me/bookmarks', label: '저장', Icon: BookmarkIcon },
    { href: me ? `/u/${me.handle}` : '/login', label: me ? '프로필' : '로그인', Icon: UserIcon },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur sm:hidden">
      <ul className="mx-auto flex h-14 max-w-[600px]">
        {items.map(({ href, label, Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <li key={label} className="flex-1">
              <Link
                href={href}
                className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] ${active ? 'font-semibold text-ink' : 'text-muted'}`}
              >
                <Icon width={22} height={22} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
