'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from './auth';

/** 로그인이 필요한 화면: 복원이 끝났는데 비로그인이면 로그인 화면으로 보낸다. */
export function useRequireLogin() {
  const { me, ready } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (ready && !me) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [ready, me, router, pathname]);
  return { me, ready };
}
