import { useId } from 'react';

/** 별표 세 줄 (로고 sfe* 의 * ). 100×100 좌표. */
const RAYS = [0, 60, 120];

/**
 * SFE 아이콘: 코랄→오렌지 그라데이션 둥근 사각형 위 흰 별표.
 * tone="glass"는 코랄 바탕 위에 올릴 때 쓰는 반투명 흰 판.
 */
export function BrandIcon({
  size = 40,
  tone = 'color',
  label = 'SFE',
  className,
}: {
  size?: number;
  tone?: 'color' | 'glass';
  /** null이면 장식용(스크린리더에서 숨김) */
  label?: string | null;
  className?: string;
}) {
  const id = useId();
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className} {...a11y}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--color-accent)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-accent-2)' }} />
        </linearGradient>
      </defs>
      {tone === 'color' ? (
        <rect width="100" height="100" rx="26" fill={`url(#${id})`} />
      ) : (
        <rect width="100" height="100" rx="26" style={{ fill: 'var(--color-on-accent)' }} fillOpacity="0.18" />
      )}
      <g style={{ stroke: 'var(--color-on-accent)' }} strokeWidth="11" strokeLinecap="round">
        {RAYS.map((r) => (
          <line key={r} x1="50" y1="27" x2="50" y2="73" transform={`rotate(${r} 50 50)`} />
        ))}
      </g>
    </svg>
  );
}
