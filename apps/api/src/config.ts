function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env ${name}`);
  return v;
}

export const config = {
  get jwtSecret() {
    return required('JWT_SECRET');
  },
  get jwtRefreshSecret() {
    return required('JWT_REFRESH_SECRET');
  },
  get corsOrigin() {
    return (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(',');
  },
  get port() {
    return Number(process.env.PORT ?? 4000);
  },
  get isProduction() {
    return process.env.NODE_ENV === 'production';
  },
  accessTtlSeconds: 15 * 60,
  refreshTtlMs: 14 * 24 * 60 * 60 * 1000,
};
