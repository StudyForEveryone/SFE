import { Injectable } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { config } from '../config';

/** 클라이언트 IP 기준 (Cloud Run 앞단이 붙인 X-Forwarded-For 마지막 값 = trust proxy 1). */
@Injectable()
export class IpThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, unknown>): Promise<string> {
    return String(req.ip ?? 'unknown');
  }
}

/** 글·댓글 작성, 로그인 등 쓰기 요청에 거는 더 엄격한 한도. */
export const WriteThrottle = () =>
  Throttle({ default: { limit: () => config.throttleWriteLimit, ttl: () => config.throttleTtlMs } });
