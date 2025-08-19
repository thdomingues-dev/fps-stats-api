import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Player } from './entities/player.entity';
import { PlayerMatchStats } from './entities/player-match-stats.entity';
import { WeaponUsage } from './entities/weapon-usage.entity';
import { PlayerStatsService } from './player-stats.service';
import { PlayerStatsController } from './player-stats.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Player, PlayerMatchStats, WeaponUsage])],
  controllers: [PlayerStatsController],
  providers: [PlayerStatsService],
  exports: [PlayerStatsService],
})
export class PlayerStatsModule {}
