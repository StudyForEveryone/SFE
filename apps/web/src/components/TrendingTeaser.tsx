import Link from 'next/link';

/** 홈 맨 위 왼쪽: 트렌드 입구. 진한 타일. */
export function TrendingTeaser() {
  return (
    <Link
      href="/trending"
      className="flex min-h-[112px] flex-col rounded-[24px] bg-ink p-4 text-paper shadow-card transition-[translate,box-shadow] duration-200 ease-out hover:shadow-card-hover motion-safe:hover:-translate-y-0.5"
    >
      <span className="text-[10px] font-bold tracking-[0.2em] text-accent">TRENDING</span>
      <span className="mt-1 text-[17px] leading-tight font-black">지금 뜨는 밈 🔥</span>
      <span className="mt-auto pt-2 text-[11px] opacity-70">3시간마다 업데이트 →</span>
    </Link>
  );
}
