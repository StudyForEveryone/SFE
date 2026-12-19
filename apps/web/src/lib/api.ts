import { createApiClient } from '@sfe/shared';
import { getAccessToken, refreshTokens } from './auth-store';
import { API_URL } from './config';

/** 브라우저용 API 클라이언트: 401이면 토큰을 갱신하고 한 번 재시도한다. */
export const api = createApiClient({
  baseUrl: API_URL,
  getAccessToken,
  onUnauthorized: refreshTokens,
});
