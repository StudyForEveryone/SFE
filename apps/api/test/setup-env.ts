import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(__dirname, '../.env'), quiet: true });
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://sfe:sfe@localhost:5432/sfe_test';
process.env.JWT_SECRET ??= 'test-access';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh';
