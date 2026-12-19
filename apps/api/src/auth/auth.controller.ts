import { WriteThrottle } from '../common/throttle';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { DevLoginInput, GoogleLoginInput, RefreshInput } from '@sfe/shared';
import { config } from '../config';
import { notFound } from '../common/errors';
import { ZodPipe } from '../common/zod.pipe';
import { AuthService } from './auth.service';
import { DevAuthProvider } from './providers/dev.provider';
import { GoogleAuthProvider } from './providers/google.provider';
import { TokenService } from './token.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
    private readonly devProvider: DevAuthProvider,
    private readonly googleProvider: GoogleAuthProvider,
  ) {}

  @Post('dev-login')
  @WriteThrottle()
  devLogin(@Body(new ZodPipe(DevLoginInput)) body: DevLoginInput) {
    if (!config.devLoginEnabled) throw notFound();
    return this.auth.loginWith(this.devProvider, body);
  }

  @Post('google')
  @WriteThrottle()
  google(@Body(new ZodPipe(GoogleLoginInput)) body: GoogleLoginInput) {
    if (!config.googleClientId) throw notFound();
    return this.auth.loginWith(this.googleProvider, body);
  }

  @Post('refresh')
  refresh(@Body(new ZodPipe(RefreshInput)) body: RefreshInput) {
    return this.tokens.rotate(body.refreshToken);
  }

  /** refresh 토큰만으로 로그아웃 (access 토큰이 만료돼도 확실히 폐기되도록). */
  @Post('logout')
  @HttpCode(204)
  async logout(@Body(new ZodPipe(RefreshInput)) body: RefreshInput) {
    await this.tokens.revoke(body.refreshToken);
  }
}
