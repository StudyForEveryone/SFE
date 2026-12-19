import { Controller, Get } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';

/** 배포 확인용. DB에 접속하지 않는다. */
@Controller('health')
@SkipThrottle()
export class HealthController {
  @Get()
  get() {
    return { status: 'ok' };
  }
}
