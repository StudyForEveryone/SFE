import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'crypto';
import type { TokenPair } from '@sfe/shared';
import type { User } from '@prisma/client';
import { config } from '../config';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthUser } from '../common/current-user.decorator';
import { unauthorized } from '../common/errors';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

@Injectable()
export class TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async issue(user: Pick<User, 'id' | 'role'>): Promise<TokenPair> {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, role: user.role },
      { secret: config.jwtSecret, expiresIn: config.accessTtlSeconds },
    );
    const refreshToken = randomBytes(32).toString('base64url');
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refreshToken),
        expiresAt: new Date(Date.now() + config.refreshTtlMs),
      },
    });
    return { accessToken, refreshToken };
  }

  async verifyAccess(token: string): Promise<AuthUser> {
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; role: AuthUser['role'] }>(token, {
        secret: config.jwtSecret,
      });
      return { id: payload.sub, role: payload.role };
    } catch {
      throw unauthorized('토큰이 유효하지 않아요');
    }
  }

  /** refresh 토큰을 회전한다: 기존 토큰 폐기 후 새 쌍 발급. */
  async rotate(refreshToken: string): Promise<TokenPair> {
    const now = new Date();
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(refreshToken) },
      include: { user: true },
    });
    if (!record || record.revokedAt || record.expiresAt <= now) throw unauthorized('다시 로그인해 주세요');
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: record.id, revokedAt: null },
      data: { revokedAt: now },
    });
    if (count === 0) throw unauthorized('다시 로그인해 주세요');
    return this.issue(record.user);
  }

  async revoke(refreshToken: string, userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash: sha256(refreshToken), userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
