'use client';

import { formatCountdown } from '@/lib/battle';
import { useNow } from '@/lib/use-now';

/** 마감까지 남은 시간, 1초마다 갱신. */
export function Countdown({ endsAt }: { endsAt: string }) {
  const now = useNow(1000);
  return (
    <time dateTime={endsAt} suppressHydrationWarning>
      {formatCountdown(new Date(endsAt).getTime() - now)}
    </time>
  );
}
