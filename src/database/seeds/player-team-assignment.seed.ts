import { DataSource } from 'typeorm';
import { Logger } from '@nestjs/common';
import { PlayerTeamAssignment } from '../../features/team-management/entities/player-team-assignment.entity';
import { Player } from '../../features/player-stats/entities/player.entity';
import { Team } from '../../features/team-management/entities/team.entity';
import { Match } from '../../features/match-management/match.entity';

export class PlayerTeamAssignmentSeed {
  private static readonly logger = new Logger(PlayerTeamAssignmentSeed.name);

  static async run(dataSource: DataSource): Promise<void> {
    const assignmentRepository = dataSource.getRepository(PlayerTeamAssignment);
    const playerRepository = dataSource.getRepository(Player);
    const teamRepository = dataSource.getRepository(Team);
    const matchRepository = dataSource.getRepository(Match);

    const existingAssignments = await assignmentRepository.count();
    if (existingAssignments > 0) {
      this.logger.log('Team assignments already exist in the database. Skipping seed.');
      return;
    }

    const players = await playerRepository.find();
    const teams = await teamRepository.find();
    const matches = await matchRepository.find();

    if (players.length === 0 || teams.length === 0 || matches.length === 0) {
      this.logger.log('No players, teams or matches. Execute the other seeds first.');
      return;
    }

    const teamAlpha = teams.find(t => t.name === 'Team Alpha');
    const teamBeta = teams.find(t => t.name === 'Team Beta');

    if (!teamAlpha || !teamBeta) {
      this.logger.log('Teams Alpha/Beta not found. Execute team seed first.');
      return;
    }

    const match1 = matches.find(m => m.gameMatchId === 'MATCH_2024_001');
    if (match1) {
      const match1Assignments = [
        { playerId: players[0]?.id, teamId: teamAlpha.id, matchId: match1.id },
        { playerId: players[1]?.id, teamId: teamAlpha.id, matchId: match1.id },
        { playerId: players[2]?.id, teamId: teamBeta.id, matchId: match1.id },
      ];

      for (const assignmentData of match1Assignments) {
        if (assignmentData.playerId) {
          const assignment = assignmentRepository.create(assignmentData);
          await assignmentRepository.save(assignment);
        }
      }
    }

    const match2 = matches.find(m => m.gameMatchId === 'MATCH_2024_002');
    if (match2) {
      const match2Assignments = [
        { playerId: players[3]?.id, teamId: teamAlpha.id, matchId: match2.id },
        { playerId: players[4]?.id, teamId: teamBeta.id, matchId: match2.id },
      ];

      for (const assignmentData of match2Assignments) {
        if (assignmentData.playerId) {
          const assignment = assignmentRepository.create(assignmentData);
          await assignmentRepository.save(assignment);
        }
      }
    }

    const activeMatch = matches.find(m => m.gameMatchId === 'MATCH_2024_004');
    if (activeMatch) {
      const activeAssignments = [
        { playerId: players[5]?.id, teamId: teamAlpha.id, matchId: activeMatch.id },
        { playerId: players[6]?.id, teamId: teamBeta.id, matchId: activeMatch.id },
      ];

      for (const assignmentData of activeAssignments) {
        if (assignmentData.playerId) {
          const assignment = assignmentRepository.create(assignmentData);
          await assignmentRepository.save(assignment);
        }
      }
    }

    const remainingMatches = matches.filter(
      m => !['MATCH_2024_001', 'MATCH_2024_002', 'MATCH_2024_004'].includes(m.gameMatchId),
    );

    const availablePlayers = players.slice(7, 12);
    const allAssignments = [];

    for (const match of remainingMatches) {
      for (let i = 0; i < availablePlayers.length; i++) {
        const player = availablePlayers[i];
        const team = i % 2 === 0 ? teamAlpha : teamBeta;

        allAssignments.push({
          playerId: player.id,
          teamId: team.id,
          matchId: match.id,
        });
      }
    }

    if (allAssignments.length) {
      const assignments = assignmentRepository.create(allAssignments);
      await assignmentRepository.save(assignments);

      this.logger.log(
        `Team assignments in batch: ${allAssignments.length} assignments for ${remainingMatches.length} matches`,
      );
    }

    this.logger.log('Team assignments created');
  }
}
