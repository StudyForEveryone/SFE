'use client';

import { HandleSchema } from '@sfe/shared';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useAuth } from '@/lib/auth';
import { safeNext } from '@/lib/safe-next';

export function LoginForm() {
  const { login } = useAuth();
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const [handle, setHandle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = HandleSchema.safeParse(handle.trim());
    if (!parsed.success) {
      setError('아이디는 영문, 숫자, _ 로 3~20자예요.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await login(parsed.data);
      router.replace(next);
    } catch {
      setError('로그인에 실패했어요. 잠시 후 다시 시도해 주세요.');
      setBusy(false);
    }
  }

  return (
    <div className="px-6 py-12">
      <h1 className="text-2xl font-extrabold">SFE 시작하기</h1>
      <p className="mt-2 text-sm text-muted">글 읽기는 로그인 없이 가능해요. 글쓰기·좋아요·저장은 로그인이 필요해요.</p>

      <div className="mt-8 space-y-2">
        <button disabled className="w-full rounded-xl bg-[#FEE500] py-3 text-sm font-semibold text-black/60 opacity-60">
          카카오로 시작하기 (준비 중)
        </button>
        <button disabled className="w-full rounded-xl border border-line py-3 text-sm font-semibold text-muted opacity-60">
          구글로 시작하기 (준비 중)
        </button>
      </div>

      <div className="my-8 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" /> 개발용 간편 로그인 <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onSubmit} className="space-y-3">
        <label className="block text-sm font-medium" htmlFor="handle">
          아이디
        </label>
        <input
          id="handle"
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder="예: goh3_kim"
          autoComplete="username"
          className="w-full rounded-xl border border-line px-4 py-3 text-[15px] outline-none focus:border-brand-500"
        />
        {error && <p className="text-sm text-rose-500">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl bg-brand-500 py-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:opacity-60"
        >
          {busy ? '들어가는 중…' : '시작하기'}
        </button>
        <p className="text-xs text-muted">처음 쓰는 아이디면 새 계정이 만들어져요.</p>
      </form>
    </div>
  );
}
