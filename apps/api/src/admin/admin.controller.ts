import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AdminUsersQuery } from '@sfe/shared';
import { JwtGuard } from '../auth/jwt.guard';
import { CurrentUser, type AuthUser } from '../common/current-user.decorator';
import { forbidden } from '../common/errors';
import { ZodPipe } from '../common/zod.pipe';
import { AdminService } from './admin.service';

/** 운영자 화면: 운영진(ADMIN)만. */
@Controller('admin')
@UseGuards(JwtGuard)
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('stats')
  stats(@CurrentUser() user: AuthUser) {
    if (user.role !== 'ADMIN') throw forbidden();
    return this.admin.stats();
  }

  @Get('users')
  users(@CurrentUser() user: AuthUser, @Query(new ZodPipe(AdminUsersQuery)) query: AdminUsersQuery) {
    if (user.role !== 'ADMIN') throw forbidden();
    return this.admin.users(query);
  }
}
