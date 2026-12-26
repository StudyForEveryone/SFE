import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) && !/\.test\./.test(f) ? [p] : [];
  });

// 색은 globals.css의 팔레트 토큰(ink, muted, line, surface, paper, canvas, accent, danger)으로만 쓴다.
const RAW_COLOR =
  /\b(?:bg|text|border|from|to|ring|fill|stroke)-(?:brand|white|rose|red|violet|purple|sky|blue|indigo|emerald|green|amber|yellow|pink|slate|gray|zinc)(?:-\d+)?\b/;

describe('palette', () => {
  it('uses only theme tokens in components (no raw Tailwind colors)', () => {
    const offenders = files(SRC).flatMap((f) =>
      readFileSync(f, 'utf8')
        .split('\n')
        .map((line, i) => (RAW_COLOR.test(line) ? `${f.slice(SRC.length + 1)}:${i + 1}` : null))
        .filter(Boolean),
    );
    expect(offenders).toEqual([]);
  });

  it('keeps the soft bento look: no ink outlines, hard offset shadows or tilted stickers', () => {
    const STICKER = /\b(?:border-ink|shadow-sticker[\w-]*|-?rotate-\d+|border-2)\b|shadow-\[\d+px_\d+px_0/;
    const offenders = files(SRC).flatMap((f) =>
      readFileSync(f, 'utf8')
        .split('\n')
        .map((line, i) => (STICKER.test(line) ? `${f.slice(SRC.length + 1)}:${i + 1}` : null))
        .filter(Boolean),
    );
    expect(offenders).toEqual([]);
  });
});
