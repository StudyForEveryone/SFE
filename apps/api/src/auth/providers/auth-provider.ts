export type AuthProviderName = 'DEV' | 'KAKAO' | 'GOOGLE';

export interface VerifiedIdentity {
  providerId: string;
  suggestedHandle: string;
  suggestedName: string;
}

/** 외부 로그인 공급자. 카카오/구글은 배포 단계에서 구현한다. */
export interface AuthProvider<Input = unknown> {
  readonly name: AuthProviderName;
  verify(input: Input): Promise<VerifiedIdentity>;
}
