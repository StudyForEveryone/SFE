import { Body, Controller, Get, Patch, Query, UseGuards } from '@nestjs/common';
import { CursorQuery, UpdateMeInput } from '@sfe/shared';
import { JwtGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user.decorator';
import { ZodPipe } from '../common/zod.pipe';
import { ReactionsService } from '../reactions/reactions.service';
import { UsersService } from './users.service';

@Controller('me')
@UseGuards(JwtGuard)
export class MeController {
  constructor(
    private readonly users: UsersService,
    private readonly reactions: ReactionsService,
  ) {}

  @Get()
  get(@CurrentUser() user: AuthUser) {
    return this.users.getMe(user.id);
  }

  @Patch()
  update(@CurrentUser() user: AuthUser, @Body(new ZodPipe(UpdateMeInput)) body: UpdateMeInput) {
    return this.users.updateMe(user.id, body);
  }

  @Get('bookmarks')
  bookmarks(@CurrentUser() user: AuthUser, @Query(new ZodPipe(CursorQuery)) query: CursorQuery) {
    return this.reactions.listBookmarks(user.id, query);
  }
}
