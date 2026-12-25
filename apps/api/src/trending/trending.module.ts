import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CronModule } from '../cron/cron.module';
import { TrendingController } from './trending.controller';
import { TrendingService } from './trending.service';
import { YOUTUBE_CLIENT, YoutubeDataApiClient } from './youtube.client';

@Module({
  imports: [AuthModule, CronModule],
  controllers: [TrendingController],
  providers: [
    TrendingService,
    { provide: YOUTUBE_CLIENT, useClass: YoutubeDataApiClient },
  ],
})
export class TrendingModule {}
