import type { CurrentBattleDto } from '@sfe/shared';
import { BattleTeaser } from './BattleTeaser';
import { TrendingTeaser } from './TrendingTeaser';

/** 홈 맨 위: 트렌드 | 밈 배틀, 1:1 스티커 두 장. */
export function HomeStickers({ battle }: { battle?: CurrentBattleDto }) {
  return (
    <div className="grid grid-cols-2 gap-3 px-4 pt-4 sm:px-5 lg:hidden">
      <TrendingTeaser />
      <BattleTeaser initial={battle} />
    </div>
  );
}
