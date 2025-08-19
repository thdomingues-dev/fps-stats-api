import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { TeamService } from '../team.service';
import { Team } from '../entities/team.entity';
import { PlayerTeamAssignment } from '../entities/player-team-assignment.entity';
import { Player } from '../../player-stats/entities/player.entity';
import { Match } from '../../match-management/match.entity';
import { GAME_CONSTANTS } from '../../../shared/constants';

describe('TeamService', () => {
  let service: TeamService;
  let teamRepository: jest.Mocked<Repository<Team>>;
  let assignmentRepository: jest.Mocked<Repository<PlayerTeamAssignment>>;
  let playerRepository: jest.Mocked<Repository<Player>>;
  let matchRepository: jest.Mocked<Repository<Match>>;

  const mockTeam: Team = {
    id: 'team-1',
    name: 'Team Alpha',
    color: GAME_CONSTANTS.TEAM_COLORS.RED,
    description: 'Red team',
    createdAt: new Date(),
    updatedAt: new Date(),
    playerAssignments: [],
  };

  const mockPlayer: Player = {
    id: 'player-1',
    name: 'TestPlayer',
    createdAt: new Date(),
    updatedAt: new Date(),
    matchStats: [],
  };

  const mockMatch: Match = {
    id: 'match-1',
    gameMatchId: 'game-match-1',
    startTime: new Date(),
    endTime: null,
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
    playerStats: [],
  };

  const mockAssignment: PlayerTeamAssignment = {
    id: 'assignment-1',
    player: mockPlayer,
    playerId: 'player-1',
    team: mockTeam,
    teamId: 'team-1',
    match: mockMatch,
    matchId: 'match-1',
    createdAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TeamService,
        {
          provide: getRepositoryToken(Team),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(PlayerTeamAssignment),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Player),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Match),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: {
            manager: {
              query: jest.fn(),
            },
          },
        },
      ],
    }).compile();

    service = module.get<TeamService>(TeamService);
    teamRepository = module.get(getRepositoryToken(Team));
    assignmentRepository = module.get(getRepositoryToken(PlayerTeamAssignment));
    playerRepository = module.get(getRepositoryToken(Player));
    matchRepository = module.get(getRepositoryToken(Match));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createTeam', () => {
    it('should create a new team successfully', async () => {
      teamRepository.findOne.mockResolvedValue(null);
      teamRepository.create.mockReturnValue(mockTeam);
      teamRepository.save.mockResolvedValue(mockTeam);

      const result = await service.createTeam(
        'Team Alpha',
        GAME_CONSTANTS.TEAM_COLORS.RED,
        'Red team',
      );

      expect(teamRepository.findOne).toHaveBeenCalledWith({ where: { name: 'Team Alpha' } });
      expect(teamRepository.create).toHaveBeenCalledWith({
        name: 'Team Alpha',
        color: GAME_CONSTANTS.TEAM_COLORS.RED,
        description: 'Red team',
      });
      expect(result).toEqual(mockTeam);
    });

    it('should throw BadRequestException if team name already exists', async () => {
      teamRepository.findOne.mockResolvedValue(mockTeam);

      await expect(
        service.createTeam('Team Alpha', GAME_CONSTANTS.TEAM_COLORS.RED),
      ).rejects.toThrow(new BadRequestException('Team with name "Team Alpha" already exists'));
    });
  });

  describe('assignPlayerToTeam', () => {
    it('should assign player to team successfully', async () => {
      playerRepository.findOne.mockResolvedValue(mockPlayer);
      teamRepository.findOne.mockResolvedValue(mockTeam);
      matchRepository.findOne.mockResolvedValue(mockMatch);
      assignmentRepository.findOne.mockResolvedValue(null);
      assignmentRepository.create.mockReturnValue(mockAssignment);
      assignmentRepository.save.mockResolvedValue(mockAssignment);

      const result = await service.assignPlayerToTeam('TestPlayer', 'team-1', 'match-1');

      expect(playerRepository.findOne).toHaveBeenCalledWith({ where: { name: 'TestPlayer' } });
      expect(teamRepository.findOne).toHaveBeenCalledWith({ where: { id: 'team-1' } });
      expect(matchRepository.findOne).toHaveBeenCalledWith({ where: { id: 'match-1' } });
      expect(result).toEqual(mockAssignment);
    });

    it('should update existing assignment', async () => {
      const existingAssignment = { ...mockAssignment, teamId: 'old-team-id' };
      playerRepository.findOne.mockResolvedValue(mockPlayer);
      teamRepository.findOne.mockResolvedValue(mockTeam);
      matchRepository.findOne.mockResolvedValue(mockMatch);
      assignmentRepository.findOne.mockResolvedValue(existingAssignment);
      assignmentRepository.save.mockResolvedValue({ ...existingAssignment, teamId: 'team-1' });

      await service.assignPlayerToTeam('TestPlayer', 'team-1', 'match-1');

      expect(existingAssignment.teamId).toBe('team-1');
      expect(assignmentRepository.save).toHaveBeenCalledWith(existingAssignment);
    });

    it('should throw NotFoundException if player not found', async () => {
      playerRepository.findOne.mockResolvedValue(null);

      await expect(
        service.assignPlayerToTeam('NonExistentPlayer', 'team-1', 'match-1'),
      ).rejects.toThrow(new NotFoundException('Player "NonExistentPlayer" not found'));
    });
  });

  describe('arePlayersOnSameTeam', () => {
    it('should return true if players are on same team', async () => {
      const assignment1 = { ...mockAssignment, playerId: 'player-1', team: mockTeam };
      const assignment2 = { ...mockAssignment, playerId: 'player-2', team: mockTeam };

      assignmentRepository.findOne
        .mockResolvedValueOnce(assignment1)
        .mockResolvedValueOnce(assignment2);

      const result = await service.arePlayersOnSameTeam('player-1', 'player-2', 'match-1');

      expect(result).toBe(true);
    });

    it('should return false if players are on different teams', async () => {
      const team2 = { ...mockTeam, id: 'team-2' };
      const assignment1 = { ...mockAssignment, playerId: 'player-1', team: mockTeam };
      const assignment2 = { ...mockAssignment, playerId: 'player-2', team: team2 };

      assignmentRepository.findOne
        .mockResolvedValueOnce(assignment1)
        .mockResolvedValueOnce(assignment2);

      const result = await service.arePlayersOnSameTeam('player-1', 'player-2', 'match-1');

      expect(result).toBe(false);
    });

    it('should return false if one player has no team', async () => {
      const assignment1 = { ...mockAssignment, playerId: 'player-1', team: mockTeam };

      assignmentRepository.findOne.mockResolvedValueOnce(assignment1).mockResolvedValueOnce(null);

      const result = await service.arePlayersOnSameTeam('player-1', 'player-2', 'match-1');

      expect(result).toBe(false);
    });
  });

  describe('getMatchTeams', () => {
    it('should return teams with players for a match', async () => {
      const player2 = { ...mockPlayer, id: 'player-2', name: 'Player2' };
      const assignment1 = { ...mockAssignment, player: mockPlayer, team: mockTeam };
      const assignment2 = { ...mockAssignment, player: player2, team: mockTeam };

      assignmentRepository.find.mockResolvedValue([assignment1, assignment2]);

      const result = await service.getMatchTeams('match-1');

      expect(result).toHaveLength(1);
      expect(result[0].team).toEqual(mockTeam);
      expect(result[0].players).toHaveLength(2);
      expect(result[0].players).toContainEqual(mockPlayer);
      expect(result[0].players).toContainEqual(player2);
    });
  });

  describe('getAllTeams', () => {
    it('should return all teams with assignments', async () => {
      teamRepository.find.mockResolvedValue([mockTeam]);

      const result = await service.getAllTeams();

      expect(teamRepository.find).toHaveBeenCalledWith({
        relations: ['playerAssignments'],
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual([mockTeam]);
    });
  });

  describe('deleteTeam', () => {
    it('should delete team and its assignments', async () => {
      teamRepository.findOne.mockResolvedValue(mockTeam);
      assignmentRepository.delete.mockResolvedValue({ affected: 1, raw: {} });
      teamRepository.delete.mockResolvedValue({ affected: 1, raw: {} });

      await service.deleteTeam('team-1');

      expect(assignmentRepository.delete).toHaveBeenCalledWith({ teamId: 'team-1' });
      expect(teamRepository.delete).toHaveBeenCalledWith('team-1');
    });

    it('should throw NotFoundException if team not found', async () => {
      teamRepository.findOne.mockResolvedValue(null);

      await expect(service.deleteTeam('nonexistent-team')).rejects.toThrow(
        new NotFoundException('Team with ID "nonexistent-team" not found'),
      );
    });
  });
});
