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
  accessTtlSeconds: 15 * 60,
  refreshTtlMs: 14 * 24 * 60 * 60 * 1000,
};
