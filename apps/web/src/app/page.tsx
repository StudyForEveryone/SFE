import type { CurrentBattleDto, Page, PostDto } from '@sfe/shared';
import { HomeFeed } from '@/components/HomeFeed';
import { HomeStickers } from '@/components/HomeStickers';
import { serverApi } from '@/lib/server-api';

export default async function HomePage() {
  // 첫 화면은 서버에서 그려서 검색엔진과 첫 화면 속도를 챙긴다. 실패하면 브라우저에서 다시 시도.
  const [initialPage, battle] = await Promise.all([
    serverApi.getFeed({}).catch((): Page<PostDto> | undefined => undefined),
    serverApi.getCurrentBattle().catch((): CurrentBattleDto | undefined => undefined),
  ]);

  return (
    <>
      <HomeStickers battle={battle} />
      <HomeFeed initialPage={initialPage} />
    </>
  );
}
