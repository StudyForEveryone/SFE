import Link from 'next/link';

/** 홈 피드 맨 위: 트렌드 탭으로 가는 입구. 살짝 기울어진 검정 스티커. */
export function TrendingTeaser() {
  return (
    <Link
      href="/trending"
      className="mx-4 mt-4 flex -rotate-1 items-center gap-3 rounded-[20px] border-2 border-ink bg-ink px-4 py-3.5 text-paper shadow-[4px_4px_0_var(--color-accent)] transition-[translate,rotate,box-shadow] duration-150 ease-out hover:shadow-[6px_6px_0_var(--color-accent)] motion-safe:hover:-translate-y-0.5 motion-safe:hover:rotate-0 sm:mx-5"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-black tracking-widest text-accent">TRENDING</span>
        <span className="block text-lg leading-tight font-black">지금 뜨는 밈 보러 가기 🔥</span>
        <span className="mt-0.5 block text-xs opacity-70">유튜브 인기 영상과 밈을 3시간마다 모아요</span>
      </span>
      <span aria-hidden className="text-2xl font-black">
        →
      </span>
    </Link>
  );
}
