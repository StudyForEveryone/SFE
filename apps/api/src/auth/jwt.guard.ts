import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { unauthorized } from '../common/errors';
import { TokenService } from './token.service';

function bearer(header: unknown): string | null {
  if (typeof header !== 'string') return null;
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}

/** 로그인 필수. */
@Injectable()
export class JwtGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const token = bearer(req.headers.authorization);
    if (!token) throw unauthorized();
    req.user = await this.tokens.verifyAccess(token);
    return true;
  }
}

/** 로그인 선택: 유효한 토큰이 있으면 req.user를 채우고, 없거나 잘못되면 비로그인으로 통과. */
@Injectable()
export class OptionalJwtGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const token = bearer(req.headers.authorization);
    if (token) req.user = await this.tokens.verifyAccess(token).catch(() => undefined);
    return true;
  }
}
