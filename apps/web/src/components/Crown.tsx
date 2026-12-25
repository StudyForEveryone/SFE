/** 주간 밈 배틀 우승자 왕관 (우승 후 7일). */
export function Crown({ crowned }: { crowned: boolean }) {
  if (!crowned) return null;
  return (
    <span aria-label="주간 밈 배틀 우승자" title="주간 밈 배틀 우승자" className="text-[13px] leading-none">
      👑
    </span>
  );
}
