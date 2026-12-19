import { Injectable } from '@nestjs/common';
import type { AuthProvider, VerifiedIdentity } from './auth-provider';

/** 개발용: handle 자체를 신원으로 사용한다. production에서는 라우트가 비활성화된다. */
@Injectable()
export class DevAuthProvider implements AuthProvider<{ handle: string }> {
  readonly name = 'DEV' as const;

  async verify({ handle }: { handle: string }): Promise<VerifiedIdentity> {
    return { providerId: handle.toLowerCase(), suggestedHandle: handle, suggestedName: handle };
  }
}
