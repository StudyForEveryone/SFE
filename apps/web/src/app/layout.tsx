import type { Metadata, Viewport } from 'next';
import { AppShell } from '@/components/AppShell';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'SFE — 누구나 무료로, 공부와 진로 정보', template: '%s · SFE' },
  description: '돈이 없어도 누구나 공부와 진로 설계에 접근할 수 있는 무료 교육 정보 커뮤니티.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#5b5bf0' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="antialiased">
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
