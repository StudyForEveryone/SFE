import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { TrendingVideosQuery } from '@sfe/shared';
import { JwtGuard, OptionalJwtGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user.decorator';
import { ApiException, forbidden } from '../common/errors';
import { WriteThrottle } from '../common/throttle';
import { ZodPipe } from '../common/zod.pipe';
import { CronGuard } from '../cron/cron.guard';
import { TrendingService } from './trending.service';

const requireAdmin = (user: AuthUser) => {
  if (user.role !== 'ADMIN') throw forbidden();
};

@Controller('trending')
export class TrendingController {
  constructor(private readonly trending: TrendingService) {}

  @Get('videos')
  @UseGuards(OptionalJwtGuard)
  videos(@Query(new ZodPipe(TrendingVideosQuery)) q: TrendingVideosQuery, @CurrentUser() user?: AuthUser) {
    return this.trending.list(q.source, user?.role === 'ADMIN');
  }

  @Get('posts')
  @UseGuards(OptionalJwtGuard)
  posts(@CurrentUser() user?: AuthUser) {
    return this.trending.posts(user?.id);
  }

  /** Cloud Scheduler 전용 (OIDC). */
  @Post('refresh')
  @HttpCode(200)
  @SkipThrottle()
  @UseGuards(CronGuard)
  async refresh() {
    const result = await this.trending.refresh();
    // 전부 실패하면 5xx: 스케줄러가 한 번 재시도하고, 실패로 기록돼 알아챌 수 있다.
    if (Object.values(result).every((r) => r === 'failed')) {
      throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, 'TRENDING_REFRESH_FAILED', '트렌드 수집에 실패했어요');
    }
    return result;
  }

  @Put('videos/:youtubeId/hidden')
  @HttpCode(204)
  @WriteThrottle()
  @UseGuards(JwtGuard)
  async hide(@Param('youtubeId') youtubeId: string, @CurrentUser() user: AuthUser) {
    requireAdmin(user);
    await this.trending.hide(youtubeId);
  }

  @Delete('videos/:youtubeId/hidden')
  @HttpCode(204)
  @WriteThrottle()
  @UseGuards(JwtGuard)
  async unhide(@Param('youtubeId') youtubeId: string, @CurrentUser() user: AuthUser) {
    requireAdmin(user);
    await this.trending.unhide(youtubeId);
  }
}
