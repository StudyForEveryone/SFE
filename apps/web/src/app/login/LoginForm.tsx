'use client';

import { HandleSchema } from '@sfe/shared';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { GoogleButton } from '@/components/GoogleButton';
import { useAuth } from '@/lib/auth';
import { safeNext } from '@/lib/safe-next';

export function LoginForm({
  googleClientId,
  devLoginEnabled,
}: {
  googleClientId: string | undefined;
  devLoginEnabled: boolean;
}) {
  const { login, loginWithGoogle } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [handle, setHandle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      router.replace(next);
    } catch {
      setError('로그인에 실패했어요. 잠시 후 다시 시도해 주세요.');
      setBusy(false);
    }
  }

  function onDevSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = HandleSchema.safeParse(handle.trim());
    if (!parsed.success) {
      setError('아이디는 영문, 숫자, _ 로 3~20자예요.');
      return;
    }
    void run(() => login(parsed.data));
  }

  return (
    <div className="px-6 py-12">
      <h1 className="text-2xl font-extrabold">SFE 시작하기</h1>
      <p className="mt-2 text-sm text-muted">글 읽기는 로그인 없이 가능해요. 글쓰기·좋아요·저장은 로그인이 필요해요.</p>

      <div className="mt-8 space-y-3">
        {googleClientId ? (
          <>
            <GoogleButton clientId={googleClientId} onCredential={(t) => void run(() => loginWithGoogle(t))} />
            <p className="text-center text-xs text-muted">이메일은 저장하지 않아요. 아이디와 이름은 나중에 바꿀 수 있어요.</p>
            <p className="text-center text-xs text-muted">
              로그인하면{' '}
              <Link href="/terms" className="underline">
                이용약관
              </Link>
              과{' '}
              <Link href="/privacy" className="underline">
                개인정보처리방침
              </Link>
              에 동의하게 돼요. 만 14세 이상만 가입할 수 있어요.
            </p>
          </>
        ) : (
          !devLoginEnabled && <p className="text-sm text-muted">로그인을 준비하고 있어요. 조금만 기다려 주세요!</p>
        )}
        {busy && <p className="text-center text-sm text-muted">들어가는 중…</p>}
        {error && <p className="text-center text-sm text-danger">{error}</p>}
      </div>

      {devLoginEnabled && (
        <>
          <div className="my-8 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" /> 개발용 간편 로그인 <span className="h-px flex-1 bg-line" />
          </div>
          <form onSubmit={onDevSubmit} className="space-y-3">
            <label className="block text-sm font-medium" htmlFor="handle">
              아이디
            </label>
            <input
              id="handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              placeholder="예: goh3_kim"
              autoComplete="username"
              className="w-full rounded-xl border-2 border-ink bg-paper px-4 py-3 text-[15px] outline-none focus:shadow-sticker"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-full bg-ink py-3 text-sm font-extrabold text-paper hover:opacity-85 disabled:opacity-60"
            >
              시작하기
            </button>
            <p className="text-xs text-muted">처음 쓰는 아이디면 새 계정이 만들어져요.</p>
          </form>
        </>
      )}
    </div>
  );
}
