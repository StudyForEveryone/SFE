import 'server-only';
import { createApiClient } from '@sfe/shared';
import { SERVER_API_URL } from './config';

/** 서버 렌더링용(비로그인 시점) API 클라이언트. 항상 최신 데이터를 가져온다. */
export const serverApi = createApiClient({
  baseUrl: SERVER_API_URL,
  getAccessToken: () => null,
  fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
});
