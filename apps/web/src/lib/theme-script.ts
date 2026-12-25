// 서버(layout)에서도 쓰는 부분: React 훅 없음.
export const THEME_KEY = 'sfe-theme';

/** 저장된 선택이 있으면 그것, 없으면 시스템 설정을 따른다. */
export function resolveDark(saved: string | null, systemDark: boolean): boolean {
  if (saved === 'dark') return true;
  if (saved === 'light') return false;
  return systemDark;
}

/** 첫 화면이 그려지기 전에 실행: 다크 모드에서 흰 화면이 번쩍이지 않게. resolveDark와 같은 규칙. */
export const themeScript = `(function(){try{var s=localStorage.getItem('${THEME_KEY}');var d=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}})();`;
