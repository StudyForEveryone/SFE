import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { systemClock } from '../battles/clock';
import { AdminController } from './admin.controller';
import { ADMIN_CLOCK, AdminService } from './admin.service';

@Module({
  imports: [AuthModule],
  controllers: [AdminController],
  providers: [AdminService, { provide: ADMIN_CLOCK, useValue: systemClock }],
})
export class AdminModule {}
