import { Suspense } from 'react';
import { DEV_LOGIN_ENABLED, GOOGLE_CLIENT_ID } from '@/lib/config';
import { LoginForm } from './LoginForm';

export const metadata = { title: '로그인' };

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm googleClientId={GOOGLE_CLIENT_ID} devLoginEnabled={DEV_LOGIN_ENABLED} />
    </Suspense>
  );
}
