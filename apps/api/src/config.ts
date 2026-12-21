function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

export const config = {
  get jwtSecret() {
    return required('JWT_SECRET');
  },
  get corsOrigin() {
    return (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(',');
  },
  get port() {
    return Number(process.env.PORT ?? 4000);
  },
  /** 개발용 간편 로그인: 명시적으로 켰을 때만 활성 (기본 꺼짐 — 배포 환경에서 실수로 열리지 않게). */
  get devLoginEnabled() {
    return process.env.ENABLE_DEV_LOGIN === 'true' && process.env.NODE_ENV !== 'production';
  },
  /** 구글 OAuth 웹 클라이언트 ID. 없으면 구글 로그인 비활성. */
  get googleClientId() {
    return process.env.GOOGLE_CLIENT_ID || undefined;
  },
  /** YouTube Data API 키. 없으면 트렌드 수집 비활성. */
  get youtubeApiKey() {
    return process.env.YOUTUBE_API_KEY || undefined;
  },
  /** Cloud Scheduler OIDC 토큰의 audience (트렌드 수집 호출 검증). */
  get cronAudience() {
    return process.env.CRON_AUDIENCE || undefined;
  },
  /** 트렌드 수집을 호출할 수 있는 스케줄러 서비스 계정 이메일. */
  get cronServiceAccount() {
    return process.env.CRON_SERVICE_ACCOUNT || undefined;
  },
  get throttleLimit() {
    // 읽기는 Vercel 서버 렌더링이 몇 개 IP로 몰아서 호출하므로 넉넉하게. 엄격한 제한은 쓰기에만.
    return Number(process.env.THROTTLE_LIMIT ?? 1000);
  },
  get throttleWriteLimit() {
    return Number(process.env.THROTTLE_WRITE_LIMIT ?? 20);
  },
  throttleTtlMs: 60_000,
  accessTtlSeconds: 15 * 60,
  refreshTtlMs: 14 * 24 * 60 * 60 * 1000,
};
