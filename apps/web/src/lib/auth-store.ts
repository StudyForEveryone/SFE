import { ApiClientError, createApiClient, type TokenPair } from '@sfe/shared';
import { API_URL } from './config';

const REFRESH_KEY = 'sfe.refresh';
let accessToken: string | null = null;

/** 토큰 갱신 전용 클라이언트: 401 재시도 로직이 없어 갱신이 재귀하지 않는다. */
export const bareApi = createApiClient({ baseUrl: API_URL, getAccessToken: () => accessToken });

export const getAccessToken = () => accessToken;

export function getRefreshToken(): string | null {
  return typeof window === 'undefined' ? null : window.localStorage.getItem(REFRESH_KEY);
}

export function setTokens(t: TokenPair): void {
  accessToken = t.accessToken;
  window.localStorage.setItem(REFRESH_KEY, t.refreshToken);
}

export function clearTokens(): void {
  accessToken = null;
  window.localStorage.removeItem(REFRESH_KEY);
}

let inflight: Promise<boolean> | null = null;

/** refresh 토큰으로 access 토큰을 새로 받는다. 동시 호출은 하나로 합친다. */
export function refreshTokens(): Promise<boolean> {
  inflight ??= (async () => {
    // 다른 탭이 먼저 회전시켜 401이 나면, 저장소에 생긴 새 토큰으로 한 번 더 시도한다.
    for (let attempt = 0; attempt < 2; attempt++) {
      const rt = getRefreshToken();
      if (!rt) return false;
      try {
        setTokens(await bareApi.refresh(rt));
        return true;
      } catch (e) {
        if (!(e instanceof ApiClientError && e.status === 401)) return false;
        if (getRefreshToken() === rt) {
          clearTokens();
          return false;
        }
      }
    }
    return false;
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}
