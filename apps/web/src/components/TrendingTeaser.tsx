import Link from 'next/link';
import { TrendIcon } from './icons';

/** 홈 피드 맨 위: 트렌드 탭으로 가는 입구. */
export function TrendingTeaser() {
  return (
    <Link
      href="/trending"
      className="flex items-center gap-3 border-b border-line bg-gradient-to-r from-brand-50 to-white px-4 py-3 hover:brightness-[0.98]"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-500 text-white">
        <TrendIcon width={18} height={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">🔥 지금 뜨는 밈 보러 가기</span>
        <span className="block text-xs text-muted">유튜브 인기 영상과 밈을 3시간마다 모아요</span>
      </span>
      <span aria-hidden className="text-muted">
        ›
      </span>
    </Link>
  );
}
