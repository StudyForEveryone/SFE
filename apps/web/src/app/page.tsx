import { Category, type Page, type PostDto } from '@sfe/shared';
import { CategoryTabs } from '@/components/CategoryTabs';
import { HomeFeed } from '@/components/HomeFeed';
import { serverApi } from '@/lib/server-api';

export default async function HomePage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const parsed = Category.safeParse(c);
  const category = parsed.success ? parsed.data : null;

  // 첫 페이지는 서버에서 그려서 검색엔진과 첫 화면 속도를 챙긴다. 실패하면 브라우저에서 다시 시도.
  let initialPage: Page<PostDto> | undefined;
  try {
    initialPage = await serverApi.getFeed({ category: category ?? undefined });
  } catch {
    initialPage = undefined;
  }

  return (
    <>
      <CategoryTabs active={category} />
      <HomeFeed key={category ?? 'ALL'} category={category} initialPage={initialPage} />
    </>
  );
}
