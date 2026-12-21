import type { Page, PostDto } from '@sfe/shared';
import { HomeFeed } from '@/components/HomeFeed';
import { TrendingTeaser } from '@/components/TrendingTeaser';
import { serverApi } from '@/lib/server-api';

export default async function HomePage() {
  // 첫 페이지는 서버에서 그려서 검색엔진과 첫 화면 속도를 챙긴다. 실패하면 브라우저에서 다시 시도.
  let initialPage: Page<PostDto> | undefined;
  try {
    initialPage = await serverApi.getFeed({});
  } catch {
    initialPage = undefined;
  }

  return (
    <>
      <TrendingTeaser />
      <HomeFeed initialPage={initialPage} />
    </>
  );
}
