import type { CurrentBattleDto, Page, PostDto } from '@sfe/shared';
import { HomeGate } from '@/components/HomeGate';
import { serverApi } from '@/lib/server-api';

export default async function HomePage() {
  // 피드 첫 페이지는 서버에서 미리 받아 두고, 로그인 여부는 브라우저에서 가린다.
  const [initialPage, battle] = await Promise.all([
    serverApi.getFeed({}).catch((): Page<PostDto> | undefined => undefined),
    serverApi.getCurrentBattle().catch((): CurrentBattleDto | undefined => undefined),
  ]);
  return <HomeGate initialPage={initialPage} battle={battle} />;
}
