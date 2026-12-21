import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CRON_TOKEN_VERIFIER, CronGuard, GoogleOidcCronVerifier } from './cron.guard';
import { TrendingController } from './trending.controller';
import { TrendingService } from './trending.service';
import { YOUTUBE_CLIENT, YoutubeDataApiClient } from './youtube.client';

@Module({
  imports: [AuthModule],
  controllers: [TrendingController],
  providers: [
    TrendingService,
    CronGuard,
    { provide: YOUTUBE_CLIENT, useClass: YoutubeDataApiClient },
    { provide: CRON_TOKEN_VERIFIER, useClass: GoogleOidcCronVerifier },
  ],
})
export class TrendingModule {}
