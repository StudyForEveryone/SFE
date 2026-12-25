import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { PostsModule } from '../posts/posts.module';
import { CommentsController } from './comments.controller';
import { CommentsService } from './comments.service';

@Module({ imports: [PostsModule, NotificationsModule], controllers: [CommentsController], providers: [CommentsService] })
export class CommentsModule {}
