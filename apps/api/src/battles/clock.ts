/** 배틀은 시간에 따라 열리고 닫힌다. 테스트에서 시각을 바꿀 수 있게 주입한다. */
export interface Clock {
  now(): Date;
}

export const BATTLE_CLOCK = Symbol('BATTLE_CLOCK');

export const systemClock: Clock = { now: () => new Date() };
