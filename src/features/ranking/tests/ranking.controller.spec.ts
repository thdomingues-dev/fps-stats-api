import { Test, TestingModule } from '@nestjs/testing';
import { RankingController } from '../ranking.controller';
import { RankingService } from '../ranking.service';
import { NotFoundException } from '@nestjs/common';

describe('RankingController', () => {
  let controller: RankingController;
  let rankingService: jest.Mocked<RankingService>;

  const mockMatchRanking = {
    matchId: 'match-1',
    gameMatchId: 'game-match-1',
    startTime: new Date('2023-01-01T10:00:00Z'),
    endTime: new Date('2023-01-01T10:30:00Z'),
    status: 'finished' as const,
    duration: 30,
    ranking: [
      {
        playerName: 'Player1',
        position: 1,
        frags: 10,
        deaths: 2,
        score: 8,
        favoriteWeapon: 'M16',
        longestKillStreak: 5,
        currentKillStreak: 0,
        noDeathAward: false,
        speedKillerAward: true,
        friendlyFireCount: 0,
        friendlyFirePenalty: 0,
      },
    ],
    totalKills: 10,
    totalDeaths: 2,
  };

  const mockGlobalRanking = {
    ranking: [
      {
        position: 1,
        playerName: 'Player1',
        totalFrags: 25,
        totalDeaths: 8,
        totalScore: 17,
        matchesPlayed: 3,
        wins: 2,
        winRate: 66.67,
        kdRatio: 3.13,
        avgFragsPerMatch: 8.33,
        avgDeathsPerMatch: 2.67,
        bestKillStreak: 7,
        noDeathAwards: 1,
        speedKillerAwards: 2,
        totalFriendlyFire: 0,
        totalFriendlyFirePenalty: 0,
        friendlyFireRate: 0,
        mostUsedWeapon: 'M16',
      },
    ],
    totalPlayers: 5,
    totalMatches: 10,
    lastUpdated: new Date('2023-01-01T12:00:00Z'),
  };

  const mockGeneralStats = {
    totalMatches: 15,
    finishedMatches: 12,
    activeMatches: 3,
    totalPlayers: 25,
    totalKills: 350,
    totalDeaths: 280,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RankingController],
      providers: [
        {
          provide: RankingService,
          useValue: {
            getMatchRanking: jest.fn(),
            getMatchRankingByGameId: jest.fn(),
            getAllMatches: jest.fn(),
            getGlobalRanking: jest.fn(),
            getGeneralStats: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<RankingController>(RankingController);
    rankingService = module.get(RankingService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getMatchRanking', () => {
    it('should return match ranking by internal ID', async () => {
      rankingService.getMatchRanking.mockResolvedValue(mockMatchRanking);

      const result = await controller.getMatchRanking('match-1');

      expect(rankingService.getMatchRanking).toHaveBeenCalledWith('match-1');
      expect(result).toEqual({
        success: true,
        data: mockMatchRanking,
      });
    });

    it('should throw NotFoundException when match not found', async () => {
      rankingService.getMatchRanking.mockRejectedValue(
        new NotFoundException('Match with ID nonexistent-match not found'),
      );

      await expect(controller.getMatchRanking('nonexistent-match')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getMatchRankingByGameId', () => {
    it('should return match ranking by game ID', async () => {
      rankingService.getMatchRankingByGameId.mockResolvedValue(mockMatchRanking);

      const result = await controller.getMatchRankingByGameId('game-match-1');

      expect(rankingService.getMatchRankingByGameId).toHaveBeenCalledWith('game-match-1');
      expect(result).toEqual({
        success: true,
        data: mockMatchRanking,
      });
    });

    it('should throw NotFoundException when game match not found', async () => {
      rankingService.getMatchRankingByGameId.mockRejectedValue(
        new NotFoundException('Match with Game ID nonexistent-game-match not found'),
      );

      await expect(controller.getMatchRankingByGameId('nonexistent-game-match')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getAllMatches', () => {
    it('should return all matches with rankings', async () => {
      const mockAllMatches = [mockMatchRanking];
      rankingService.getAllMatches.mockResolvedValue(mockAllMatches);

      const result = await controller.getAllMatches();

      expect(rankingService.getAllMatches).toHaveBeenCalled();
      expect(result).toEqual({
        success: true,
        data: mockAllMatches,
      });
    });

    it('should return empty array when no matches exist', async () => {
      rankingService.getAllMatches.mockResolvedValue([]);

      const result = await controller.getAllMatches();

      expect(result).toEqual({
        success: true,
        data: [],
      });
    });
  });

  describe('getGlobalRanking', () => {
    it('should return global ranking successfully', async () => {
      rankingService.getGlobalRanking.mockResolvedValue(mockGlobalRanking);

      const result = await controller.getGlobalRanking();

      expect(rankingService.getGlobalRanking).toHaveBeenCalled();
      expect(result).toEqual({
        success: true,
        data: mockGlobalRanking,
      });
    });

    it('should handle empty global ranking', async () => {
      const emptyRanking = {
        ranking: [],
        totalPlayers: 0,
        totalMatches: 0,
        lastUpdated: new Date(),
      };
      rankingService.getGlobalRanking.mockResolvedValue(emptyRanking);

      const result = await controller.getGlobalRanking();

      expect(result).toEqual({
        success: true,
        data: emptyRanking,
      });
    });
  });

  describe('getGeneralStats', () => {
    it('should return general statistics', async () => {
      rankingService.getGeneralStats.mockResolvedValue(mockGeneralStats);

      const result = await controller.getGeneralStats();

      expect(rankingService.getGeneralStats).toHaveBeenCalled();
      expect(result).toEqual({
        success: true,
        data: mockGeneralStats,
      });
    });

    it('should handle zero statistics', async () => {
      const zeroStats = {
        totalMatches: 0,
        finishedMatches: 0,
        activeMatches: 0,
        totalPlayers: 0,
        totalKills: 0,
        totalDeaths: 0,
      };
      rankingService.getGeneralStats.mockResolvedValue(zeroStats);

      const result = await controller.getGeneralStats();

      expect(result).toEqual({
        success: true,
        data: zeroStats,
      });
    });
  });
});
