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
      <h1 className="border-b border-line px-4 py-3 text-lg font-bold">저장한 글</h1>
      <Feed
        queryKey={postKeys.bookmarks(me.id)}
        fetchPage={(cursor) => api.getBookmarks(cursor)}
        empty="🔖 를 눌러 나중에 다시 볼 글을 저장해 보세요."
      />
    </>
  );
}
