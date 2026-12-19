import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { DevLoginInput, RefreshInput } from '@sfe/shared';
import { config } from '../config';
import { CurrentUser, type AuthUser } from '../common/current-user.decorator';
import { notFound } from '../common/errors';
import { ZodPipe } from '../common/zod.pipe';
import { AuthService } from './auth.service';
import { JwtGuard } from './jwt.guard';
import { DevAuthProvider } from './providers/dev.provider';
import { TokenService } from './token.service';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
    private readonly devProvider: DevAuthProvider,
  ) {}

  @Post('dev-login')
  devLogin(@Body(new ZodPipe(DevLoginInput)) body: DevLoginInput) {
    if (config.isProduction) throw notFound();
    return this.auth.loginWith(this.devProvider, body);
  }

  @Post('refresh')
  refresh(@Body(new ZodPipe(RefreshInput)) body: RefreshInput) {
    return this.tokens.rotate(body.refreshToken);
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(JwtGuard)
  async logout(@CurrentUser() user: AuthUser, @Body(new ZodPipe(RefreshInput)) body: RefreshInput) {
    await this.tokens.revoke(body.refreshToken, user.id);
  }
}
