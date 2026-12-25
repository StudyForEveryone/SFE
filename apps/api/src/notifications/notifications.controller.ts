import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { MarkNotificationsReadInput } from '@sfe/shared';
import { SkipThrottle } from '@nestjs/throttler';
import { JwtGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user.decorator';
import { ZodPipe } from '../common/zod.pipe';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtGuard)
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.notifications.list(user.id);
  }

  /** 보고 있는 동안 1분마다 불린다. 가벼운 조회라 요청 제한에서 뺀다. */
  @Get('unread-count')
  @SkipThrottle()
  unreadCount(@CurrentUser() user: AuthUser) {
    return this.notifications.unreadCount(user.id);
  }

  @Post('read')
  @HttpCode(204)
  markRead(@Body(new ZodPipe(MarkNotificationsReadInput)) body: MarkNotificationsReadInput, @CurrentUser() user: AuthUser) {
    return this.notifications.markReadUpTo(user.id, new Date(body.before));
  }
}
