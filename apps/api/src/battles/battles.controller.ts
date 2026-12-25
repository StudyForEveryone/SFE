import { Body, Controller, Delete, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { CreateBattleEntryInput, CreateBattleTopicInput } from '@sfe/shared';
import { JwtGuard, OptionalJwtGuard } from '../auth/jwt.guard';
import { forbidden } from '../common/errors';
import { CurrentUser, type AuthUser } from '../common/current-user.decorator';
import { WriteThrottle } from '../common/throttle';
import { ZodPipe } from '../common/zod.pipe';
import { CronGuard } from '../cron/cron.guard';
import { BattlesService } from './battles.service';

function assertAdmin(user: AuthUser) {
  if (user.role !== 'ADMIN') throw forbidden();
}

@Controller('battles')
export class BattlesController {
  constructor(private readonly battles: BattlesService) {}

  @Get('current')
  @UseGuards(OptionalJwtGuard)
  current(@CurrentUser() user?: AuthUser) {
    return this.battles.current(user?.id);
  }

  @Post('current/entries')
  @UseGuards(JwtGuard)
  @WriteThrottle()
  enter(@CurrentUser() user: AuthUser, @Body(new ZodPipe(CreateBattleEntryInput)) body: CreateBattleEntryInput) {
    return this.battles.enter(user.id, body);
  }

  @Get('winners')
  @UseGuards(OptionalJwtGuard)
  winners(@CurrentUser() user?: AuthUser) {
    return this.battles.winners(user?.id);
  }

  @Get('topics')
  @UseGuards(JwtGuard)
  topics(@CurrentUser() user: AuthUser) {
    assertAdmin(user);
    return this.battles.openTopics();
  }

  @Post('topics')
  @UseGuards(JwtGuard)
  @WriteThrottle()
  createTopic(@CurrentUser() user: AuthUser, @Body(new ZodPipe(CreateBattleTopicInput)) body: CreateBattleTopicInput) {
    assertAdmin(user);
    return this.battles.createTopic(body);
  }

  @Delete('topics/:id')
  @HttpCode(204)
  @UseGuards(JwtGuard)
  @WriteThrottle()
  deleteTopic(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    assertAdmin(user);
    return this.battles.deleteTopic(id);
  }

  /** Cloud Scheduler: 월요일 0시 5분(KST)에 지난 배틀을 마감한다. */
  @Post('close')
  @HttpCode(200)
  @SkipThrottle()
  @UseGuards(CronGuard)
  close() {
    return this.battles.closeDue();
  }
}
