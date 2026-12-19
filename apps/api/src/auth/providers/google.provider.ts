import { Inject, Injectable } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { config } from '../../config';
import { unauthorized } from '../../common/errors';
import { handleBase } from '../handle';
import type { AuthProvider, VerifiedIdentity } from './auth-provider';

export interface GoogleIdentity {
  sub: string;
  email?: string;
  emailVerified: boolean;
  name?: string;
}

export interface GoogleIdTokenVerifier {
  verify(idToken: string): Promise<GoogleIdentity>;
}

export const GOOGLE_ID_TOKEN_VERIFIER = Symbol('GOOGLE_ID_TOKEN_VERIFIER');

/** 구글 공개키로 ID 토큰 서명·만료·audience(우리 client id)를 검증한다. */
export class GoogleAuthLibraryVerifier implements GoogleIdTokenVerifier {
  private readonly client = new OAuth2Client();

  async verify(idToken: string): Promise<GoogleIdentity> {
    const ticket = await this.client.verifyIdToken({ idToken, audience: config.googleClientId });
    const p = ticket.getPayload();
    if (!p?.sub) throw new Error('no subject');
    return { sub: p.sub, email: p.email, emailVerified: p.email_verified === true, name: p.name };
  }
}

/** 이메일은 handle 후보를 만드는 데만 쓰고 저장하지 않는다. */
@Injectable()
export class GoogleAuthProvider implements AuthProvider<{ idToken: string }> {
  readonly name = 'GOOGLE' as const;

  constructor(@Inject(GOOGLE_ID_TOKEN_VERIFIER) private readonly verifier: GoogleIdTokenVerifier) {}

  async verify({ idToken }: { idToken: string }): Promise<VerifiedIdentity> {
    let id: GoogleIdentity;
    try {
      id = await this.verifier.verify(idToken);
    } catch {
      throw unauthorized('구글 로그인 정보를 확인하지 못했어요');
    }
    if (!id.emailVerified) throw unauthorized('이메일 인증이 완료된 구글 계정만 사용할 수 있어요');
    const suggestedHandle = handleBase(id.email, id.name);
    const suggestedName = (id.name?.trim() || suggestedHandle).slice(0, 30);
    return { providerId: id.sub, suggestedHandle, suggestedName };
  }
}
