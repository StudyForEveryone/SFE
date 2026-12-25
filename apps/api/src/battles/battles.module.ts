import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CronModule } from '../cron/cron.module';
import { BattlesController } from './battles.controller';
import { BattlesService } from './battles.service';
import { BATTLE_CLOCK, systemClock } from './clock';

@Module({
  imports: [AuthModule, CronModule],
  controllers: [BattlesController],
  providers: [BattlesService, { provide: BATTLE_CLOCK, useValue: systemClock }],
})
export class BattlesModule {}
