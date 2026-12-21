import type { Metadata, Viewport } from 'next';
import { AppShell } from '@/components/AppShell';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: { default: 'SFE — 일상과 생각을 가볍게 나누는 SNS', template: '%s · SFE' },
  description: '짧은 글로 일상과 생각을 가볍게 나누는 SNS.',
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
