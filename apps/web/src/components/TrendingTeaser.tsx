import Link from 'next/link';

/** 홈 맨 위 왼쪽: 트렌드 입구. 살짝 기울어진 검정 스티커. */
export function TrendingTeaser() {
  return (
    <Link
      href="/trending"
      className="flex min-h-[112px] -rotate-1 flex-col rounded-[20px] border-2 border-ink bg-ink p-3.5 text-paper shadow-[4px_4px_0_var(--color-accent)] transition-[translate,rotate,box-shadow] duration-150 ease-out hover:shadow-[6px_6px_0_var(--color-accent)] motion-safe:hover:-translate-y-0.5 motion-safe:hover:rotate-0"
    >
      <span className="text-[10px] font-black tracking-[0.2em] text-accent">TRENDING</span>
      <span className="mt-1 text-[17px] leading-tight font-black">지금 뜨는 밈 🔥</span>
      <span className="mt-auto pt-2 text-[11px] opacity-70">3시간마다 업데이트 →</span>
    </Link>
  );
}
