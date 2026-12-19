import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CursorQuery } from '@sfe/shared';
import { OptionalJwtGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user.decorator';
import { ZodPipe } from '../common/zod.pipe';
import { PostsService } from '../posts/posts.service';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly posts: PostsService,
  ) {}

  @Get(':handle')
  profile(@Param('handle') handle: string) {
    return this.users.getProfile(handle);
  }

  @Get(':handle/posts')
  @UseGuards(OptionalJwtGuard)
  async userPosts(
    @Param('handle') handle: string,
    @Query(new ZodPipe(CursorQuery)) query: CursorQuery,
    @CurrentUser() viewer?: AuthUser,
  ) {
    const user = await this.users.findByHandleOrThrow(handle);
    return this.posts.findByAuthor(user.id, query, viewer?.id);
  }
}
