'use client';

import { Suspense } from 'react';
import { LoginForm } from '@/app/login/LoginForm';
import { card } from '@/lib/card';
import { DEV_LOGIN_ENABLED, GOOGLE_CLIENT_ID } from '@/lib/config';
import { BrandIcon } from './BrandIcon';

/** 로그인 화면: 왼쪽은 브랜드(넓은 화면에서만), 오른쪽은 세로 가운데 로그인 카드. */
export function LoginScreen() {
  return (
    <div className="flex min-h-dvh">
      <section
        aria-label="SFE 소개"
        className="relative hidden flex-1 flex-col justify-center overflow-hidden bg-linear-135 from-accent to-accent-2 px-12 text-on-accent md:flex lg:px-20"
      >
        <BrandIcon size={96} tone="glass" label={null} />
        <p className="mt-8 text-5xl leading-[1.05] font-black tracking-[-0.04em] lg:text-6xl">
          가볍게,
          <br />
          지금 이 순간.
        </p>
        <p className="mt-5 text-lg font-medium opacity-90">일상 한 줄 · 주간 밈 배틀 · 오늘의 트렌드</p>
        {/* 장식: 흐릿한 큰 별표 */}
        <BrandIcon size={420} tone="glass" label={null} className="pointer-events-none absolute -right-24 -bottom-28 opacity-40" />
      </section>

      <div className="flex flex-1 items-center justify-center px-5 py-10">
        <div className={`w-full max-w-[400px] p-8 sm:p-10 ${card}`}>
          <div className="flex items-center gap-3">
            <BrandIcon size={44} />
            <span className="text-[28px] font-black tracking-[-0.06em]">
              sfe<span className="text-accent">*</span>
            </span>
          </div>
          <h1 className="mt-8 text-2xl font-extrabold tracking-tight">시작하기</h1>
          <p className="mt-1.5 text-sm text-muted md:hidden">가볍게, 지금 이 순간. 일상 한 줄 · 밈 배틀 · 트렌드</p>
          <p className="mt-1.5 hidden text-sm text-muted md:block">구글 계정으로 3초 만에 들어와요.</p>
          <Suspense>
            <LoginForm googleClientId={GOOGLE_CLIENT_ID} devLoginEnabled={DEV_LOGIN_ENABLED} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
