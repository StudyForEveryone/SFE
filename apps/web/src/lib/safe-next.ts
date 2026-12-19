const PROBE = 'http://sfe.invalid';

/**
 * 로그인 후 돌아갈 경로: 같은 사이트 내부 경로만 허용 (오픈 리다이렉트 방지).
 * 문자열 비교 대신 브라우저와 같은 방식으로 URL을 해석해 출처를 확인한다
 * (브라우저는 탭·줄바꿈을 지우므로 "/\t/evil.com" 은 //evil.com 이 된다).
 */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith('/')) return '/';
  try {
    const u = new URL(next, PROBE);
    if (u.origin !== PROBE) return '/';
    return u.pathname + u.search + u.hash;
  } catch {
    return '/';
  }
}
