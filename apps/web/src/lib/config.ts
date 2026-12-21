export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';
/** SSR에서 API를 부를 때 쓰는 주소 (컨테이너 내부 주소 등). 없으면 공개 주소. */
export const SERVER_API_URL = process.env.API_URL ?? API_URL;
/** 구글 OAuth 웹 클라이언트 ID (없으면 구글 로그인 버튼 숨김). */
export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || undefined;
/** 개발용 간편 로그인 폼 표시 여부 (API의 ENABLE_DEV_LOGIN과 짝). */
export const DEV_LOGIN_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DEV_LOGIN === 'true';
/** 개인정보·약관 문의 이메일 (Vercel 환경 변수로 설정, 저장소에는 넣지 않음). */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || undefined;
