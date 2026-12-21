import type { PostDto, TrendingVideosDto } from '@sfe/shared';
import { TrendingView } from '@/components/TrendingView';
import { serverApi } from '@/lib/server-api';

export const metadata = { title: '트렌드' };

export default async function TrendingPage() {
  // 첫 화면은 서버에서 그린다. 실패하면 브라우저에서 다시 불러온다.
  const [videos, posts] = await Promise.all([
    serverApi.getTrendingVideos('MEME').catch((): TrendingVideosDto | undefined => undefined),
    serverApi.getTrendingPosts().catch((): PostDto[] | undefined => undefined),
  ]);
  return <TrendingView initialVideos={videos} initialPosts={posts} />;
}
