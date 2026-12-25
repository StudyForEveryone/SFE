import { useSyncExternalStore } from 'react';
import { THEME_KEY } from './theme-script';

export { resolveDark, THEME_KEY } from './theme-script';

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  // 직접 고른 적이 없으면 시스템 설정 변경을 따라간다.
  const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
  const onSystem = (e: MediaQueryListEvent) => {
    if (!localStorage.getItem(THEME_KEY)) document.documentElement.classList.toggle('dark', e.matches);
  };
  mq?.addEventListener('change', onSystem);
  return () => {
    observer.disconnect();
    mq?.removeEventListener('change', onSystem);
  };
}

/** 지금 화면이 다크 모드인지. */
export function useIsDark(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains('dark'),
    () => false,
  );
}

export function setDark(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark);
  localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
}
