export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
/** SSR에서 API를 부를 때 쓰는 주소 (컨테이너 내부 주소 등). 없으면 공개 주소. */
export const SERVER_API_URL = process.env.API_URL ?? API_URL;
