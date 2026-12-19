import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(__dirname, '../.env'), quiet: true });
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://sfe:sfe@localhost:5432/sfe_test';
process.env.JWT_SECRET ??= 'test-access';
process.env.ENABLE_DEV_LOGIN = 'true';
process.env.THROTTLE_LIMIT = '100000';
process.env.THROTTLE_WRITE_LIMIT = '100000';
