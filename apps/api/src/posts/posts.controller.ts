import { WriteThrottle } from '../common/throttle';
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { CreatePostInput, FeedQuery } from '@sfe/shared';
import { JwtGuard, OptionalJwtGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user.decorator';
import { ZodPipe } from '../common/zod.pipe';
import { PostsService } from './posts.service';

@Controller('posts')
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Get()
  @UseGuards(OptionalJwtGuard)
  feed(@Query(new ZodPipe(FeedQuery)) query: FeedQuery & { limit: number }, @CurrentUser() user?: AuthUser) {
    return this.posts.findFeed(query, user?.id);
  }

  @Post()
  @WriteThrottle()
  @UseGuards(JwtGuard)
  create(@CurrentUser() user: AuthUser, @Body(new ZodPipe(CreatePostInput)) body: CreatePostInput) {
    return this.posts.create(user.id, body);
  }

  @Get(':id')
  @UseGuards(OptionalJwtGuard)
  findOne(@Param('id') id: string, @CurrentUser() user?: AuthUser) {
    return this.posts.findOne(id, user?.id);
  }

  @Delete(':id')
  @HttpCode(204)
  @UseGuards(JwtGuard)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.posts.remove(id, user);
  }
}
