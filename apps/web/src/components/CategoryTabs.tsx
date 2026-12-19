import { CATEGORY_LABEL, type Category } from '@sfe/shared';
import Link from 'next/link';

const TABS: { key: Category | null; label: string }[] = [
  { key: null, label: '전체' },
  ...(Object.keys(CATEGORY_LABEL) as Category[]).map((key) => ({ key, label: CATEGORY_LABEL[key] })),
];

export function CategoryTabs({ active }: { active: Category | null }) {
  return (
    <nav className="sticky top-14 z-10 flex border-b border-line bg-white/90 backdrop-blur" aria-label="카테고리">
      {TABS.map(({ key, label }) => {
        const on = key === active;
        return (
          <Link
            key={label}
            href={key ? `/?c=${key}` : '/'}
            scroll={false}
            aria-current={on ? 'page' : undefined}
            className={`relative flex-1 py-3 text-center text-sm ${on ? 'font-bold text-ink' : 'text-muted hover:bg-surface'}`}
          >
            {label}
            {on && <span className="absolute inset-x-1/3 bottom-0 h-[3px] rounded-full bg-brand-500" />}
          </Link>
        );
      })}
    </nav>
  );
}
