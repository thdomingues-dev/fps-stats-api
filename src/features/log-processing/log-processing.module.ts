import { Module } from '@nestjs/common';
import { LogParserService } from './log-parser.service';
import { LogProcessorService } from './log-processor.service';
import { LogProcessingController } from './log-processing.controller';
import { MatchModule } from '../match-management/match.module';
import { PlayerStatsModule } from '../player-stats/player-stats.module';
import { TeamModule } from '../team-management/team.module';

@Module({
  imports: [MatchModule, PlayerStatsModule, TeamModule],
  controllers: [LogProcessingController],
  providers: [LogParserService, LogProcessorService],
  exports: [LogParserService, LogProcessorService],
})
export class LogProcessingModule {}
