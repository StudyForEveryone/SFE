import { Module } from '@nestjs/common';
import { CRON_TOKEN_VERIFIER, CronGuard, GoogleOidcCronVerifier } from './cron.guard';

/** Cloud Scheduler가 OIDC 토큰으로 부르는 엔드포인트용 가드. */
@Module({
  providers: [CronGuard, { provide: CRON_TOKEN_VERIFIER, useClass: GoogleOidcCronVerifier }],
  exports: [CronGuard, CRON_TOKEN_VERIFIER],
})
export class CronModule {}
