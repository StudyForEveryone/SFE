import { Injectable } from '@nestjs/common';
import type { Me, ProfileDto, UpdateMeInput } from '@sfe/shared';
import { notFound } from '../common/errors';
import { PrismaService } from '../prisma/prisma.service';
import { toMe, isCrowned } from './user.mapper';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(id: string): Promise<Me> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw notFound();
    return toMe(user);
  }

  async updateMe(id: string, input: UpdateMeInput): Promise<Me> {
    return toMe(await this.prisma.user.update({ where: { id }, data: input }));
  }

  async findByHandleOrThrow(handle: string) {
    const user = await this.prisma.user.findUnique({ where: { handle } });
    if (!user) throw notFound('사용자를 찾을 수 없어요');
    return user;
  }

  async getProfile(handle: string): Promise<ProfileDto> {
    const user = await this.findByHandleOrThrow(handle);
    const postCount = await this.prisma.post.count({ where: { authorId: user.id, deletedAt: null } });
    return {
      handle: user.handle,
      displayName: user.displayName,
      bio: user.bio,
      role: user.role,
      crowned: isCrowned(user.crownUntil),
      postCount,
      createdAt: user.createdAt.toISOString(),
    };
  }
}
