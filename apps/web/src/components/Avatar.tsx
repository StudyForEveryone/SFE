const COLORS = ['bg-violet-500', 'bg-sky-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-indigo-500'];

function colorFor(handle: string) {
  let h = 0;
  for (const ch of handle) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function Avatar({ handle, name, size = 40 }: { handle: string; name: string; size?: number }) {
  return (
    <span
      className={`${colorFor(handle)} inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {[...name][0]}
    </span>
  );
}
