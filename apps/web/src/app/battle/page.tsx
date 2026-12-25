import type { CurrentBattleDto } from '@sfe/shared';
import { BattleView } from '@/components/BattleView';
import { serverApi } from '@/lib/server-api';

export const metadata = { title: '주간 밈 배틀' };

export default async function BattlePage() {
  const initial = await serverApi.getCurrentBattle().catch((): CurrentBattleDto | undefined => undefined);
  return <BattleView initial={initial} />;
}
