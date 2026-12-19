import { Controller, Delete, HttpCode, Param, Put, UseGuards } from '@nestjs/common';
import { JwtGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user.decorator';
import { ReactionsService } from './reactions.service';

@Controller('posts/:id')
@UseGuards(JwtGuard)
export class ReactionsController {
  constructor(private readonly reactions: ReactionsService) {}

  @Put('like')
  @HttpCode(204)
  like(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.reactions.like(user.id, id);
  }

  @Delete('like')
  @HttpCode(204)
  unlike(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.reactions.unlike(user.id, id);
  }

  @Put('bookmark')
  @HttpCode(204)
  bookmark(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.reactions.bookmark(user.id, id);
  }

  @Delete('bookmark')
  @HttpCode(204)
  unbookmark(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.reactions.unbookmark(user.id, id);
  }
}
