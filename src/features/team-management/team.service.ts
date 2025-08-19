import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Team } from './entities/team.entity';
import { PlayerTeamAssignment } from './entities/player-team-assignment.entity';
import { Player } from '../player-stats/entities/player.entity';
import { Match } from '../match-management/match.entity';
import { GAME_CONSTANTS } from '../../shared/constants';

@Injectable()
export class TeamService {
  private readonly logger = new Logger(TeamService.name);

  constructor(
    @InjectRepository(Team)
    private readonly teamRepository: Repository<Team>,
    @InjectRepository(PlayerTeamAssignment)
    private readonly assignmentRepository: Repository<PlayerTeamAssignment>,
    @InjectRepository(Player)
    private readonly playerRepository: Repository<Player>,
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    private readonly dataSource: DataSource,
  ) {}

  async createTeam(name: string, color: string, description?: string): Promise<Team> {
    const existingTeam = await this.teamRepository.findOne({ where: { name } });
    if (existingTeam) {
      throw new BadRequestException(`Team with name "${name}" already exists`);
    }

    const team = this.teamRepository.create({ name, color, description });
    return this.teamRepository.save(team);
  }

  async assignPlayerToTeam(
    playerName: string,
    teamId: string,
    matchId: string,
  ): Promise<PlayerTeamAssignment> {
    const player = await this.playerRepository.findOne({ where: { name: playerName } });
    if (!player) {
      throw new NotFoundException(`Player "${playerName}" not found`);
    }

    const team = await this.teamRepository.findOne({ where: { id: teamId } });
    if (!team) {
      throw new NotFoundException(`Team with ID "${teamId}" not found`);
    }

    const match = await this.matchRepository.findOne({ where: { id: matchId } });
    if (!match) {
      throw new NotFoundException(`Match with ID "${matchId}" not found`);
    }

    const existingAssignment = await this.assignmentRepository.findOne({
      where: { playerId: player.id, matchId },
    });

    if (existingAssignment) {
      existingAssignment.teamId = teamId;
      return this.assignmentRepository.save(existingAssignment);
    }

    const assignment = this.assignmentRepository.create({
      playerId: player.id,
      teamId,
      matchId,
    });

    return this.assignmentRepository.save(assignment);
  }

  async getPlayerTeam(playerId: string, matchId: string): Promise<Team | null> {
    const assignment = await this.assignmentRepository.findOne({
      where: { playerId, matchId },
      relations: ['team'],
    });

    return assignment?.team || null;
  }

  async autoAssignPlayersToTeams(matchId: string, currentPlayers?: string[]): Promise<void> {
    const existingAssignments = await this.assignmentRepository.find({
      where: { matchId },
    });
    const assignedPlayerIds = new Set(existingAssignments.map(a => a.playerId));

    let playersToAssign: { playerId: string }[] = [];

    if (currentPlayers && currentPlayers.length > 0) {
      playersToAssign = currentPlayers
        .filter(playerId => !assignedPlayerIds.has(playerId))
        .map(playerId => ({ playerId }));
    } else {
      const unassignedPlayers = await this.dataSource.manager.query(
        `
        SELECT DISTINCT pms."playerId" 
        FROM player_match_stats pms 
        LEFT JOIN player_team_assignments pta ON pta."playerId" = pms."playerId" AND pta."matchId" = pms."matchId"
        WHERE pms."matchId" = $1 AND pta.id IS NULL
      `,
        [matchId],
      );
      playersToAssign = unassignedPlayers;
    }

    if (playersToAssign.length === 0) {
      return;
    }

    const teams = await this.ensureDefaultTeams();
    const [teamA, teamB] = teams;

    const shuffledPlayers = this.shuffleArray([...playersToAssign]);
    // balance teams by always assigning to the smaller side
    let teamACount = existingAssignments.filter(a => a.teamId === teamA.id).length;
    let teamBCount = existingAssignments.filter(a => a.teamId === teamB.id).length;
    for (const { playerId } of shuffledPlayers) {
      const targetTeam = teamACount <= teamBCount ? teamA : teamB;
      const existingAssignment = await this.assignmentRepository.findOne({
        where: { playerId, matchId },
      });
      if (!existingAssignment) {
        await this.assignmentRepository.save({
          playerId,
          teamId: targetTeam.id,
          matchId,
        });
        if (targetTeam.id === teamA.id) {
          teamACount++;
        } else {
          teamBCount++;
        }
      }
    }

    this.logger.log(
      `Auto-assigned ${shuffledPlayers.length} players to teams for match ${matchId}`,
    );
  }

  async ensurePlayersHaveTeams(matchId: string, playerIds: string[]): Promise<void> {
    const teams = await this.ensureDefaultTeams();
    const [teamA, teamB] = teams;

    const existingAssignments = await this.assignmentRepository.find({
      where: { matchId },
    });

    const assignedPlayerIds = new Set(existingAssignments.map(a => a.playerId));
    const playersNeedingAssignment = playerIds.filter(id => !assignedPlayerIds.has(id));

    if (playersNeedingAssignment.length === 0) {
      return;
    }

    const teamACount = existingAssignments.filter(a => a.teamId === teamA.id).length;
    const teamBCount = existingAssignments.filter(a => a.teamId === teamB.id).length;

    for (let i = 0; i < playersNeedingAssignment.length; i++) {
      const playerId = playersNeedingAssignment[i];

      const currentTeamACount = teamACount + Math.floor(i / 2) + (i % 2 === 0 ? 1 : 0);
      const currentTeamBCount = teamBCount + Math.floor(i / 2) + (i % 2 === 1 ? 1 : 0);

      const targetTeam = currentTeamACount <= currentTeamBCount ? teamA : teamB;

      await this.assignmentRepository.save({
        playerId,
        teamId: targetTeam.id,
        matchId,
      });
    }

    this.logger.log(
      `Ensured ${playersNeedingAssignment.length} players have team assignments for match ${matchId}`,
    );
  }

  private async ensureDefaultTeams(): Promise<Team[]> {
    let teamA = await this.teamRepository.findOne({ where: { name: 'Team Alpha' } });
    let teamB = await this.teamRepository.findOne({ where: { name: 'Team Beta' } });

    if (!teamA) {
      teamA = await this.teamRepository.save({
        name: 'Team Alpha',
        color: GAME_CONSTANTS.TEAM_COLORS.RED,
        description: 'Red team',
      });
    }

    if (!teamB) {
      teamB = await this.teamRepository.save({
        name: 'Team Beta',
        color: GAME_CONSTANTS.TEAM_COLORS.BLUE,
        description: 'Blue team',
      });
    }

    return [teamA, teamB];
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  async getMatchTeams(matchId: string): Promise<{ team: Team; players: Player[] }[]> {
    const assignments = await this.assignmentRepository.find({
      where: { matchId },
      relations: ['team', 'player'],
    });

    const teamsMap = new Map<string, { team: Team; players: Player[] }>();

    assignments.forEach(assignment => {
      const teamId = assignment.team.id;
      if (!teamsMap.has(teamId)) {
        teamsMap.set(teamId, { team: assignment.team, players: [] });
      }
      teamsMap.get(teamId)!.players.push(assignment.player);
    });

    return Array.from(teamsMap.values());
  }

  async arePlayersOnSameTeam(
    player1Id: string,
    player2Id: string,
    matchId: string,
  ): Promise<boolean> {
    const player1Team = await this.getPlayerTeam(player1Id, matchId);
    const player2Team = await this.getPlayerTeam(player2Id, matchId);

    if (!player1Team || !player2Team) {
      return false;
    }

    const sameTeam = player1Team.id === player2Team.id;

    return sameTeam;
  }

  async getAllTeams(): Promise<Team[]> {
    return this.teamRepository.find({
      relations: ['playerAssignments'],
      order: { createdAt: 'DESC' },
    });
  }

  async deleteTeam(teamId: string): Promise<void> {
    const team = await this.teamRepository.findOne({ where: { id: teamId } });
    if (!team) {
      throw new NotFoundException(`Team with ID "${teamId}" not found`);
    }

    await this.assignmentRepository.delete({ teamId });

    await this.teamRepository.delete(teamId);
  }

  async removePlayerFromMatch(playerId: string, matchId: string): Promise<void> {
    await this.assignmentRepository.delete({ playerId, matchId });
  }
}
