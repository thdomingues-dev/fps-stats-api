import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Team } from './entities/team.entity';
import { PlayerTeamAssignment } from './entities/player-team-assignment.entity';
import { Player } from '../player-stats/entities/player.entity';
import { Match } from '../match-management/match.entity';
import { TeamService } from './team.service';
import { TeamController } from './team.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Team, PlayerTeamAssignment, Player, Match])],
  controllers: [TeamController],
  providers: [TeamService],
  exports: [TeamService],
})
export class TeamModule {}
