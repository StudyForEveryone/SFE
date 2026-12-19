import { Injectable } from '@nestjs/common';
import type { AuthResult } from '@sfe/shared';
import { PrismaService } from '../prisma/prisma.service';
import { toMe } from '../users/user.mapper';
import type { AuthProvider } from './providers/auth-provider';
import { TokenService } from './token.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
  ) {}

  async loginWith<I>(provider: AuthProvider<I>, input: I): Promise<AuthResult> {
    const id = await provider.verify(input);
    const user = await this.prisma.user.upsert({
      where: { provider_providerId: { provider: provider.name, providerId: id.providerId } },
      update: {},
      create: {
        provider: provider.name,
        providerId: id.providerId,
        handle: id.suggestedHandle,
        displayName: id.suggestedName,
      },
    });
    return { tokens: await this.tokens.issue(user), user: toMe(user) };
  }
}
