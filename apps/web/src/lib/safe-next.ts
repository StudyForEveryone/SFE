/** 로그인 후 돌아갈 경로: 같은 사이트 내부 경로만 허용 (오픈 리다이렉트 방지). */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/';
  return next;
}
