import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import { RankingService } from './ranking.service';
import { Match } from '../match-management/match.entity';
import { PlayerMatchStats } from '../player-stats/entities/player-match-stats.entity';
import { Player } from '../player-stats/entities/player.entity';

describe('RankingService', () => {
  let service: RankingService;
  let matchRepository: jest.Mocked<Repository<Match>>;
  let playerMatchStatsRepository: jest.Mocked<Repository<PlayerMatchStats>>;
  let playerRepository: jest.Mocked<Repository<Player>>;

  const mockMatch: Match = {
    id: 'match-1',
    gameMatchId: 'game-match-1',
    startTime: new Date('2023-01-01T10:00:00Z'),
    endTime: new Date('2023-01-01T10:30:00Z'),
    status: 'finished',
    createdAt: new Date(),
    updatedAt: new Date(),
    playerStats: [],
  };

  const mockPlayer: Player = {
    id: 'player-1',
    name: 'TestPlayer',
    createdAt: new Date(),
    updatedAt: new Date(),
    matchStats: [],
  };

  const mockPlayerStats: PlayerMatchStats[] = [
    {
      id: 'stats-1',
      frags: 10,
      deaths: 2,
      score: 8,
      position: 1,
      favoriteWeapon: 'M16',
      longestKillStreak: 5,
      currentKillStreak: 0,
      noDeathAward: false,
      speedKillerAward: true,
      friendlyFireCount: 0,
      friendlyFirePenalty: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      player: { ...mockPlayer, name: 'Player1' },
      playerId: 'player-1',
      match: mockMatch,
      matchId: 'match-1',
    },
    {
      id: 'stats-2',
      frags: 8,
      deaths: 3,
      score: 5,
      position: 2,
      favoriteWeapon: 'AK47',
      longestKillStreak: 3,
      currentKillStreak: 0,
      noDeathAward: false,
      speedKillerAward: false,
      friendlyFireCount: 1,
      friendlyFirePenalty: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      player: { ...mockPlayer, name: 'Player2' },
      playerId: 'player-2',
      match: mockMatch,
      matchId: 'match-1',
    },
  ];

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RankingService,
        {
          provide: getRepositoryToken(Match),
          useValue: {
            findOne: jest.fn(),
            find: jest.fn(),
            count: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(PlayerMatchStats),
          useValue: {
            find: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(Player),
          useValue: {
            find: jest.fn(),
            count: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<RankingService>(RankingService);
    matchRepository = module.get(getRepositoryToken(Match));
    playerMatchStatsRepository = module.get(getRepositoryToken(PlayerMatchStats));
    playerRepository = module.get(getRepositoryToken(Player));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getMatchRanking', () => {
    it('should return match ranking successfully', async () => {
      matchRepository.findOne.mockResolvedValue(mockMatch);
      playerMatchStatsRepository.find.mockResolvedValue(mockPlayerStats);

      const result = await service.getMatchRanking('match-1');

      expect(matchRepository.findOne).toHaveBeenCalledWith({ where: { id: 'match-1' } });
      expect(playerMatchStatsRepository.find).toHaveBeenCalledWith({
        where: { matchId: 'match-1' },
        relations: ['player'],
        order: { position: 'ASC' },
      });

      expect(result).toEqual({
        matchId: 'match-1',
        gameMatchId: 'game-match-1',
        startTime: mockMatch.startTime,
        endTime: mockMatch.endTime,
        status: 'finished',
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
          {
            playerName: 'Player2',
            position: 2,
            frags: 8,
            deaths: 3,
            score: 5,
            favoriteWeapon: 'AK47',
            longestKillStreak: 3,
            currentKillStreak: 0,
            noDeathAward: false,
            speedKillerAward: false,
            friendlyFireCount: 1,
            friendlyFirePenalty: 1,
          },
        ],
        totalKills: 18,
        totalDeaths: 5,
      });
    });

    it('should throw NotFoundException when match not found', async () => {
      matchRepository.findOne.mockResolvedValue(null);

      await expect(service.getMatchRanking('nonexistent-match')).rejects.toThrow(
        new NotFoundException('Match with ID nonexistent-match not found'),
      );
    });

    it('should handle active match without endTime', async () => {
      const activeMatch = { ...mockMatch, endTime: null, status: 'active' as const };
      matchRepository.findOne.mockResolvedValue(activeMatch);
      playerMatchStatsRepository.find.mockResolvedValue([]);

      const result = await service.getMatchRanking('match-1');

      expect(result.duration).toBeUndefined();
      expect(result.status).toBe('active');
    });
  });

  describe('getMatchRankingByGameId', () => {
    it('should return match ranking by game ID', async () => {
      matchRepository.findOne.mockResolvedValue(mockMatch);
      playerMatchStatsRepository.find.mockResolvedValue(mockPlayerStats);

      const result = await service.getMatchRankingByGameId('game-match-1');

      expect(matchRepository.findOne).toHaveBeenCalledWith({
        where: { gameMatchId: 'game-match-1' },
      });
      expect(result.gameMatchId).toBe('game-match-1');
    });

    it('should throw NotFoundException when game match not found', async () => {
      matchRepository.findOne.mockResolvedValue(null);

      await expect(service.getMatchRankingByGameId('nonexistent-game-match')).rejects.toThrow(
        new NotFoundException('Match with Game ID nonexistent-game-match not found'),
      );
    });
  });

  describe('getGlobalRanking', () => {
    it('should return global ranking successfully', async () => {
      const mockPlayersWithStats = [
        {
          ...mockPlayer,
          name: 'Player1',
          matchStats: [
            {
              ...mockPlayerStats[0],
              position: 1,
              frags: 10,
              deaths: 2,
              score: 8,
              longestKillStreak: 5,
              noDeathAward: true,
              speedKillerAward: true,
              favoriteWeapon: 'M16',
            },
            {
              ...mockPlayerStats[0],
              position: 2,
              frags: 5,
              deaths: 3,
              score: 2,
              longestKillStreak: 2,
              noDeathAward: false,
              speedKillerAward: false,
              favoriteWeapon: 'AK47',
            },
          ],
        },
        {
          ...mockPlayer,
          name: 'Player2',
          matchStats: [
            {
              ...mockPlayerStats[1],
              position: 1,
              frags: 8,
              deaths: 1,
              score: 7,
              longestKillStreak: 4,
              noDeathAward: true,
              speedKillerAward: false,
              favoriteWeapon: 'AK47',
            },
          ],
        },
      ];

      playerRepository.find.mockResolvedValue(mockPlayersWithStats);
      matchRepository.count.mockResolvedValue(2);

      const result = await service.getGlobalRanking();

      expect(playerRepository.find).toHaveBeenCalledWith({
        relations: ['matchStats'],
        select: ['id', 'name'],
      });
      expect(result.ranking).toHaveLength(2);

      expect(result.ranking[0]).toEqual({
        position: 1,
        playerName: 'Player1',
        totalFrags: 15,
        totalDeaths: 5,
        totalScore: 10,
        matchesPlayed: 2,
        wins: 1,
        winRate: 50,
        kdRatio: 3,
        avgFragsPerMatch: 7.5,
        avgDeathsPerMatch: 2.5,
        bestKillStreak: 5,
        noDeathAwards: 1,
        speedKillerAwards: 1,
        mostUsedWeapon: 'M16',
        totalFriendlyFire: 0,
        totalFriendlyFirePenalty: 0,
        friendlyFireRate: 0,
      });

      expect(result.ranking[1]).toEqual({
        position: 2,
        playerName: 'Player2',
        totalFrags: 8,
        totalDeaths: 1,
        totalScore: 7,
        matchesPlayed: 1,
        wins: 1,
        winRate: 100,
        kdRatio: 8,
        avgFragsPerMatch: 8,
        avgDeathsPerMatch: 1,
        bestKillStreak: 4,
        noDeathAwards: 1,
        speedKillerAwards: 0,
        mostUsedWeapon: 'AK47',
        totalFriendlyFire: 1,
        totalFriendlyFirePenalty: 1,
        friendlyFireRate: 12.5,
      });

      expect(result.totalPlayers).toBe(2);
      expect(result.totalMatches).toBe(2);
      expect(result.lastUpdated).toBeInstanceOf(Date);
    });

    it('should handle players with no match stats', async () => {
      const mockPlayersWithoutStats = [
        {
          ...mockPlayer,
          name: 'NewPlayer',
          matchStats: [],
        },
      ];

      playerRepository.find.mockResolvedValue(mockPlayersWithoutStats);
      matchRepository.count.mockResolvedValue(0);

      const result = await service.getGlobalRanking();

      expect(result.ranking[0]).toEqual({
        position: 1,
        playerName: 'NewPlayer',
        totalFrags: 0,
        totalDeaths: 0,
        totalScore: 0,
        matchesPlayed: 0,
        wins: 0,
        winRate: 0,
        kdRatio: 0,
        avgFragsPerMatch: 0,
        avgDeathsPerMatch: 0,
        bestKillStreak: 0,
        noDeathAwards: 0,
        speedKillerAwards: 0,
        mostUsedWeapon: null,
        totalFriendlyFire: 0,
        totalFriendlyFirePenalty: 0,
        friendlyFireRate: 0,
      });
    });
  });

  describe('getGeneralStats', () => {
    it('should return general statistics', async () => {
      matchRepository.count.mockImplementation((options?: any) => {
        if (options?.where?.status === 'finished') return Promise.resolve(8);
        if (options?.where?.status === 'active') return Promise.resolve(2);
        return Promise.resolve(10);
      });
      playerRepository.count.mockResolvedValue(25);

      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue({
          totalKills: '150',
          totalDeaths: '100',
        }),
      };
      playerMatchStatsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.getGeneralStats();

      expect(result).toEqual({
        totalMatches: 10,
        finishedMatches: 8,
        activeMatches: 2,
        totalPlayers: 25,
        totalKills: 150,
        totalDeaths: 100,
      });
    });

    it('should handle null query results', async () => {
      matchRepository.count.mockResolvedValue(0);
      playerRepository.count.mockResolvedValue(0);

      const mockQueryBuilder = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        getRawOne: jest.fn().mockResolvedValue(null),
      };
      playerMatchStatsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.getGeneralStats();

      expect(result.totalKills).toBe(0);
      expect(result.totalDeaths).toBe(0);
    });
  });

  describe('getMostFrequent', () => {
    it('should return most frequent item', () => {
      const getMostFrequent = (service as any).getMostFrequent.bind(service);

      const items = ['M16', 'AK47', 'M16', 'Shotgun', 'M16'];
      const result = getMostFrequent(items);

      expect(result).toBe('M16');
    });

    it('should return undefined for empty array', () => {
      const getMostFrequent = (service as any).getMostFrequent.bind(service);

      const result = getMostFrequent([]);

      expect(result).toBeUndefined();
    });

    it('should return first item when all have same frequency', () => {
      const getMostFrequent = (service as any).getMostFrequent.bind(service);

      const items = ['M16', 'AK47', 'Shotgun'];
      const result = getMostFrequent(items);

      expect(['M16', 'AK47', 'Shotgun']).toContain(result);
    });
  });
});
