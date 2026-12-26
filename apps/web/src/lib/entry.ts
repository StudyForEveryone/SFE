'use client';

import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';
import { useAuth } from './auth';
import { getRefreshToken } from './auth-store';

const subscribe = (cb: () => void) => {
  window.addEventListener('storage', cb);
  return () => window.removeEventListener('storage', cb);
};

/**
 * 첫 화면에서 누구인지: 'member' 피드, 'guest' 로그인 화면, 'unknown' 서버 렌더(아직 모름).
 * 이 브라우저에 로그인 기록(refresh 토큰)이 있으면 확인을 기다리지 않고 바로 피드로 —
 * 확인해 보니 만료였다면 그때 로그인 화면으로 바뀐다.
 */
export function useEntry(): 'member' | 'guest' | 'unknown' {
  const { me, ready } = useAuth();
  const hasSession = useSyncExternalStore(subscribe, () => !!getRefreshToken(), () => null);
  if (me) return 'member';
  if (ready) return 'guest';
  if (hasSession === null) return 'unknown';
  return hasSession ? 'member' : 'guest';
}

/** 메뉴 없이 화면 전체를 쓰는 곳: 로그인 화면, 비로그인으로 들어온 첫 화면. */
export function useBareScreen(): boolean {
  const pathname = usePathname();
  const entry = useEntry();
  return pathname === '/login' || (pathname === '/' && entry !== 'member');
}
