'use client';

import Script from 'next/script';
import { useEffect, useEffectEvent, useRef, useState } from 'react';

interface GsiWindow {
  google?: {
    accounts: {
      id: {
        initialize(opts: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: string }): void;
        renderButton(el: HTMLElement, opts: Record<string, unknown>): void;
      };
    };
  };
}

/** Google Identity Services 버튼. 로그인하면 구글 ID 토큰(credential)을 넘겨준다. */
export function GoogleButton({ clientId, onCredential }: { clientId: string; onCredential: (idToken: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(() => typeof window !== 'undefined' && !!(window as GsiWindow).google);
  const handleCredential = useEffectEvent((idToken: string) => onCredential(idToken));

  useEffect(() => {
    const gsi = (window as GsiWindow).google?.accounts.id;
    if (!loaded || !gsi || !ref.current) return;
    gsi.initialize({ client_id: clientId, callback: (r) => handleCredential(r.credential) });
    gsi.renderButton(ref.current, {
      theme: 'outline',
      size: 'large',
      shape: 'pill',
      text: 'continue_with',
      locale: 'ko',
      width: Math.min(ref.current.offsetWidth || 320, 400),
    });
  }, [loaded, clientId]);

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onLoad={() => setLoaded(true)} />
      <div ref={ref} aria-label="구글로 시작하기" className="flex min-h-11 w-full justify-center" />
    </>
  );
}
