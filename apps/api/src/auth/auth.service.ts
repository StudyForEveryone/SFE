import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { AuthResult } from '@sfe/shared';
import { randomInt } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { toMe } from '../users/user.mapper';
import { withSuffix } from './handle';
import type { AuthProvider } from './providers/auth-provider';
import { TokenService } from './token.service';

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
  ) {}

  async loginWith<I>(provider: AuthProvider<I>, input: I): Promise<AuthResult> {
    const id = await provider.verify(input);
    const where = { provider_providerId: { provider: provider.name, providerId: id.providerId } };

    // 후보 handle이 이미 쓰이면 숫자를 붙여 다시 시도한다.
    // 같은 계정의 동시 첫 로그인으로 충돌하면, 다음 시도에서 이미 만들어진 사용자를 찾는다.
    const candidates = [
      id.suggestedHandle,
      ...Array.from({ length: 8 }, (_, i) => withSuffix(id.suggestedHandle, i + 2)),
      ...Array.from({ length: 3 }, () => withSuffix(id.suggestedHandle, randomInt(1000, 10000))),
    ];
    for (const handle of candidates) {
      try {
        const user = await this.prisma.user.upsert({
          where,
          update: {},
          create: {
            provider: provider.name,
            providerId: id.providerId,
            handle,
            displayName: id.suggestedName,
          },
        });
        return { tokens: await this.tokens.issue(user), user: toMe(user) };
      } catch (e) {
        if (!isUniqueViolation(e)) throw e;
        const existing = await this.prisma.user.findUnique({ where });
        if (existing) return { tokens: await this.tokens.issue(existing), user: toMe(existing) };
      }
    }
    throw new Error('could not allocate a unique handle');
  }
}
