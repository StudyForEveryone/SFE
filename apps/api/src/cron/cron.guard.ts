import { CanActivate, ExecutionContext, Inject, Injectable, Logger } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { notFound } from '../common/errors';
import { config } from '../config';

export interface CronTokenVerifier {
  verify(idToken: string): Promise<{ email?: string; emailVerified: boolean }>;
}

export const CRON_TOKEN_VERIFIER = Symbol('CRON_TOKEN_VERIFIER');

/** Cloud Scheduler가 보낸 구글 OIDC 토큰: 서명·만료·발급자, audience(CRON_AUDIENCE)를 검증한다. */
export class GoogleOidcCronVerifier implements CronTokenVerifier {
  private readonly client = new OAuth2Client();

  async verify(idToken: string) {
    const ticket = await this.client.verifyIdToken({ idToken, audience: config.cronAudience });
    const p = ticket.getPayload();
    return { email: p?.email, emailVerified: p?.email_verified === true };
  }
}

/**
 * 트렌드 수집은 스케줄러 서비스 계정만 호출할 수 있다.
 * 설정이 없거나 토큰이 틀리면 엔드포인트가 없는 것처럼 404.
 */
@Injectable()
export class CronGuard implements CanActivate {
  private readonly log = new Logger(CronGuard.name);

  constructor(@Inject(CRON_TOKEN_VERIFIER) private readonly verifier: CronTokenVerifier) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const { youtubeApiKey, cronAudience, cronServiceAccount } = config;
    if (!youtubeApiKey || !cronAudience || !cronServiceAccount) throw notFound();
    const header = ctx.switchToHttp().getRequest().headers.authorization;
    const [scheme, token] = typeof header === 'string' ? header.split(' ') : [];
    if (scheme?.toLowerCase() !== 'bearer' || !token) throw notFound();
    const id = await this.verifier.verify(token).catch(() => null);
    if (!id || !id.emailVerified || id.email !== cronServiceAccount) {
      this.log.warn('rejected trending refresh call');
      throw notFound();
    }
    return true;
  }
}
