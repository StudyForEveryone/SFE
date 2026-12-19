import { WriteThrottle } from '../common/throttle';
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Query, UseGuards } from '@nestjs/common';
import { CreateCommentInput } from '@sfe/shared';
import { JwtGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user.decorator';
import { ZodPipe } from '../common/zod.pipe';
import { CommentsService } from './comments.service';

@Controller()
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Get('posts/:postId/comments')
  list(@Param('postId') postId: string, @Query('cursor') cursor?: string) {
    return this.comments.list(postId, cursor || undefined);
  }

  @Post('posts/:postId/comments')
  @WriteThrottle()
  @UseGuards(JwtGuard)
  create(
    @Param('postId') postId: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(CreateCommentInput)) body: CreateCommentInput,
  ) {
    return this.comments.create(postId, user.id, body);
  }

  @Delete('comments/:id')
  @HttpCode(204)
  @UseGuards(JwtGuard)
  remove(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.comments.remove(id, user);
  }
}
