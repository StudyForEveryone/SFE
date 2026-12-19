import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtGuard, OptionalJwtGuard } from './jwt.guard';
import { DevAuthProvider } from './providers/dev.provider';
import { TokenService } from './token.service';

@Global()
@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, TokenService, JwtGuard, OptionalJwtGuard, DevAuthProvider],
  exports: [TokenService, JwtGuard, OptionalJwtGuard],
})
export class AuthModule {}
