import { Test, TestingModule } from '@nestjs/testing';
import { TeamController } from '../team.controller';
import { TeamService } from '../team.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { GAME_CONSTANTS } from '../../../shared/constants';

describe('TeamController', () => {
  let controller: TeamController;
  let teamService: jest.Mocked<TeamService>;

  const mockTeam = {
    id: 'team-1',
    name: 'Team Alpha',
    color: GAME_CONSTANTS.TEAM_COLORS.RED,
    description: 'Red team',
    createdAt: new Date(),
    updatedAt: new Date(),
    playerAssignments: [],
  };

  const mockAssignment = {
    id: 'assignment-1',
    player: {
      id: 'player-1',
      name: 'TestPlayer',
      createdAt: new Date(),
      updatedAt: new Date(),
      matchStats: [],
    },
    playerId: 'player-1',
    team: mockTeam,
    teamId: 'team-1',
    match: {
      id: 'match-1',
      gameMatchId: 'game-1',
      startTime: new Date(),
      endTime: null,
      status: 'active' as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      playerStats: [],
    },
    matchId: 'match-1',
    createdAt: new Date(),
  };

  const mockMatchTeams = [
    {
      team: mockTeam,
      players: [
        {
          id: 'player-1',
          name: 'Player1',
          createdAt: new Date(),
          updatedAt: new Date(),
          matchStats: [],
        },
        {
          id: 'player-2',
          name: 'Player2',
          createdAt: new Date(),
          updatedAt: new Date(),
          matchStats: [],
        },
      ],
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TeamController],
      providers: [
        {
          provide: TeamService,
          useValue: {
            createTeam: jest.fn(),
            getAllTeams: jest.fn(),
            assignPlayerToTeam: jest.fn(),
            getMatchTeams: jest.fn(),
            deleteTeam: jest.fn(),
            removePlayerFromMatch: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<TeamController>(TeamController);
    teamService = module.get(TeamService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('createTeam', () => {
    it('should create a team successfully', async () => {
      teamService.createTeam.mockResolvedValue(mockTeam);

      const result = await controller.createTeam({
        name: 'Team Alpha',
        color: GAME_CONSTANTS.TEAM_COLORS.RED,
        description: 'Red team',
      });

      expect(teamService.createTeam).toHaveBeenCalledWith(
        'Team Alpha',
        GAME_CONSTANTS.TEAM_COLORS.RED,
        'Red team',
      );
      expect(result).toEqual({
        success: true,
        message: 'Team created successfully',
        data: mockTeam,
      });
    });

    it('should handle team creation error', async () => {
      teamService.createTeam.mockRejectedValue(
        new BadRequestException('Team with name "Team Alpha" already exists'),
      );

      await expect(
        controller.createTeam({
          name: 'Team Alpha',
          color: GAME_CONSTANTS.TEAM_COLORS.RED,
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getAllTeams', () => {
    it('should return all teams', async () => {
      teamService.getAllTeams.mockResolvedValue([mockTeam]);

      const result = await controller.getAllTeams();

      expect(teamService.getAllTeams).toHaveBeenCalled();
      expect(result).toEqual({
        success: true,
        data: [mockTeam],
      });
    });

    it('should return empty array when no teams exist', async () => {
      teamService.getAllTeams.mockResolvedValue([]);

      const result = await controller.getAllTeams();

      expect(result).toEqual({
        success: true,
        data: [],
      });
    });
  });

  describe('assignPlayerToTeam', () => {
    it('should assign player to team successfully', async () => {
      teamService.assignPlayerToTeam.mockResolvedValue(mockAssignment);

      const result = await controller.assignPlayerToTeam('match-1', {
        playerName: 'TestPlayer',
        teamId: 'team-1',
      });

      expect(teamService.assignPlayerToTeam).toHaveBeenCalledWith(
        'TestPlayer',
        'team-1',
        'match-1',
      );
      expect(result).toEqual({
        success: true,
        message: 'Player assigned to team successfully',
        data: mockAssignment,
      });
    });

    it('should handle assignment errors', async () => {
      teamService.assignPlayerToTeam.mockRejectedValue(
        new NotFoundException('Player "NonExistent" not found'),
      );

      await expect(
        controller.assignPlayerToTeam('match-1', {
          playerName: 'NonExistent',
          teamId: 'team-1',
        }),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getMatchTeams', () => {
    it('should return teams for a match', async () => {
      teamService.getMatchTeams.mockResolvedValue(mockMatchTeams);

      const result = await controller.getMatchTeams('match-1');

      expect(teamService.getMatchTeams).toHaveBeenCalledWith('match-1');
      expect(result).toEqual({
        success: true,
        data: mockMatchTeams,
      });
    });

    it('should return empty array for match with no teams', async () => {
      teamService.getMatchTeams.mockResolvedValue([]);

      const result = await controller.getMatchTeams('match-1');

      expect(result).toEqual({
        success: true,
        data: [],
      });
    });
  });

  describe('deleteTeam', () => {
    it('should delete team successfully', async () => {
      teamService.deleteTeam.mockResolvedValue();

      const result = await controller.deleteTeam('team-1');

      expect(teamService.deleteTeam).toHaveBeenCalledWith('team-1');
      expect(result).toEqual({
        success: true,
        message: 'Team deleted successfully',
      });
    });

    it('should handle team not found error', async () => {
      teamService.deleteTeam.mockRejectedValue(
        new NotFoundException('Team with ID "nonexistent" not found'),
      );

      await expect(controller.deleteTeam('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('removePlayerFromMatch', () => {
    it('should remove player from match teams', async () => {
      teamService.removePlayerFromMatch.mockResolvedValue();

      const result = await controller.removePlayerFromMatch('match-1', 'player-1');

      expect(teamService.removePlayerFromMatch).toHaveBeenCalledWith('player-1', 'match-1');
      expect(result).toEqual({
        success: true,
        message: 'Player removed from match teams',
      });
    });
  });
});
