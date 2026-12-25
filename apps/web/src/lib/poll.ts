/** 알림 확인 간격. 보고 있는 동안만, 입력이 없으면 멈춰서 DB가 잠들 수 있게 한다. */
export const POLL_MS = 120_000;
export const IDLE_AFTER_MS = 600_000;

export function pollInterval(lastActiveAt: number, now: number = Date.now()): number | false {
  return now - lastActiveAt > IDLE_AFTER_MS ? false : POLL_MS;
}
