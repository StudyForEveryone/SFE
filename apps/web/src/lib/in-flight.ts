/**
 * 같은 키의 작업이 진행 중이면 새 실행을 무시한다 (예: 좋아요 연타 시 요청 순서가 뒤바뀌는 것 방지).
 * 실행했으면 true, 무시했으면 false. 작업의 오류는 그대로 던진다.
 */
export function createInFlightGuard() {
  const pending = new Set<string>();
  return {
    async run(key: string, fn: () => Promise<void>): Promise<boolean> {
      if (pending.has(key)) return false;
      pending.add(key);
      try {
        await fn();
        return true;
      } finally {
        pending.delete(key);
      }
    },
  };
}
