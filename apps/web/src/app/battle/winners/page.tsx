import type { BattleWinnerDto } from '@sfe/shared';
import { BattleWinners } from '@/components/BattleWinners';
import { serverApi } from '@/lib/server-api';

export const metadata = { title: '명예의 전당' };

export default async function BattleWinnersPage() {
  const initial = await serverApi.getBattleWinners().catch((): BattleWinnerDto[] | undefined => undefined);
  return <BattleWinners initial={initial} />;
}
