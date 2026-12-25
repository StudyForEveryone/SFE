import type { ReactNode } from 'react';
import { CONTACT_EMAIL } from '@/lib/config';

export const LEGAL_EFFECTIVE_DATE = '2026년 12월 21일';

export function LegalDoc({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="px-5 py-8 text-[15px] leading-7 text-ink [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_table]:my-3 [&_table]:w-full [&_table]:text-sm [&_td]:border [&_td]:border-line [&_td]:p-2 [&_td]:align-top [&_th]:border [&_th]:border-line [&_th]:bg-surface [&_th]:p-2 [&_th]:text-left">
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="mt-1 text-sm text-muted">시행일: {LEGAL_EFFECTIVE_DATE}</p>
      {children}
    </article>
  );
}

export function Contact() {
  return CONTACT_EMAIL ? (
    <a className="text-ink underline underline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>
      {CONTACT_EMAIL}
    </a>
  ) : (
    <span>서비스 내 공지로 안내하는 운영팀 연락처</span>
  );
}
