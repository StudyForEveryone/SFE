// 팔레트(globals.css)의 프로필 색. 클래스 이름은 Tailwind가 찾을 수 있게 그대로 적는다.
const COLORS = ['bg-avatar-1', 'bg-avatar-2', 'bg-avatar-3', 'bg-avatar-4', 'bg-avatar-5', 'bg-avatar-6'];

function colorFor(handle: string) {
  let h = 0;
  for (const ch of handle) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function Avatar({ handle, name, size = 40 }: { handle: string; name: string; size?: number }) {
  return (
    <span
      className={`${colorFor(handle)} inline-flex shrink-0 items-center justify-center rounded-full border-2 border-ink font-black text-on-accent`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {[...name][0]}
    </span>
  );
}
