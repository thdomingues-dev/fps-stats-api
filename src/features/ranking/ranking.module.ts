import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Match } from '../match-management/match.entity';
import { PlayerMatchStats } from '../player-stats/entities/player-match-stats.entity';
import { Player } from '../player-stats/entities/player.entity';
import { RankingService } from './ranking.service';
import { RankingController } from './ranking.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Match, PlayerMatchStats, Player])],
  controllers: [RankingController],
  providers: [RankingService],
  exports: [RankingService],
})
export class RankingModule {}
