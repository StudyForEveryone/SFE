'use client';

import { Feed } from '@/components/Feed';
import { api } from '@/lib/api';
import { postKeys } from '@/lib/post-cache';
import { useRequireLogin } from '@/lib/require-login';

export default function BookmarksPage() {
  const { me } = useRequireLogin();
  if (!me) return null;
  return (
    <>
      <h1 className="px-4 pt-4 pb-1 text-2xl font-black tracking-tight">저장한 글</h1>
      <Feed
        queryKey={postKeys.bookmarks(me.id)}
        fetchPage={(cursor) => api.getBookmarks(cursor)}
        empty="🔖 를 눌러 나중에 다시 볼 글을 저장해 보세요."
      />
    </>
  );
}
