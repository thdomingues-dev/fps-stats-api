import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PlayerStatsService } from '../player-stats.service';
import { Player } from '../entities/player.entity';
import { PlayerMatchStats } from '../entities/player-match-stats.entity';
import { WeaponUsage } from '../entities/weapon-usage.entity';

describe('PlayerStatsService', () => {
  let service: PlayerStatsService;
  let playerRepository: jest.Mocked<Repository<Player>>;
  let playerMatchStatsRepository: jest.Mocked<Repository<PlayerMatchStats>>;
  let weaponUsageRepository: jest.Mocked<Repository<WeaponUsage>>;

  const mockPlayer: Player = {
    id: 'player-1',
    name: 'TestPlayer',
    createdAt: new Date(),
    updatedAt: new Date(),
    matchStats: [],
  };

  const mockPlayerStats: PlayerMatchStats = {
    id: 'stats-1',
    frags: 5,
    deaths: 2,
    score: 3,
    position: 1,
    favoriteWeapon: 'M16',
    longestKillStreak: 3,
    currentKillStreak: 0,
    noDeathAward: false,
    speedKillerAward: false,
    friendlyFireCount: 0,
    friendlyFirePenalty: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    player: mockPlayer,
    playerId: 'player-1',
    match: null as any,
    matchId: 'match-1',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PlayerStatsService,
        {
          provide: getRepositoryToken(Player),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(PlayerMatchStats),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            count: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(WeaponUsage),
          useValue: {
            findOne: jest.fn(),
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<PlayerStatsService>(PlayerStatsService);
    playerRepository = module.get(getRepositoryToken(Player));
    playerMatchStatsRepository = module.get(getRepositoryToken(PlayerMatchStats));
    weaponUsageRepository = module.get(getRepositoryToken(WeaponUsage));
  });

  beforeEach(() => {
    jest.clearAllMocks();

    weaponUsageRepository.findOne.mockResolvedValue(null);
    weaponUsageRepository.create.mockReturnValue({
      killCount: 0,
    } as WeaponUsage);
    weaponUsageRepository.save.mockResolvedValue({} as WeaponUsage);
    weaponUsageRepository.find.mockResolvedValue([]);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOrCreatePlayer', () => {
    it('should return existing player if found', async () => {
      playerRepository.findOne.mockResolvedValue(mockPlayer);

      const result = await service.findOrCreatePlayer('TestPlayer');

      expect(playerRepository.findOne).toHaveBeenCalledWith({ where: { name: 'TestPlayer' } });
      expect(result).toEqual(mockPlayer);
    });

    it('should create new player if not found', async () => {
      playerRepository.findOne.mockResolvedValue(null);
      playerRepository.create.mockReturnValue(mockPlayer);
      playerRepository.save.mockResolvedValue(mockPlayer);

      const result = await service.findOrCreatePlayer('TestPlayer');

      expect(playerRepository.findOne).toHaveBeenCalledWith({ where: { name: 'TestPlayer' } });
      expect(playerRepository.create).toHaveBeenCalledWith({ name: 'TestPlayer' });
      expect(playerRepository.save).toHaveBeenCalledWith(mockPlayer);
      expect(result).toEqual(mockPlayer);
    });
  });

  describe('updatePlayerStats', () => {
    it('should create new stats if not found', async () => {
      playerMatchStatsRepository.findOne.mockResolvedValue(null);
      playerMatchStatsRepository.count.mockResolvedValue(5);
      playerMatchStatsRepository.create.mockReturnValue(mockPlayerStats);
      playerMatchStatsRepository.save.mockResolvedValue(mockPlayerStats);

      const result = await service.updatePlayerStats('player-1', 'match-1', 'kill', 'M16');

      expect(playerMatchStatsRepository.findOne).toHaveBeenCalledWith({
        where: { playerId: 'player-1', matchId: 'match-1' },
      });
      expect(playerMatchStatsRepository.create).toHaveBeenCalledWith({
        playerId: 'player-1',
        matchId: 'match-1',
        frags: 0,
        deaths: 0,
        score: 0,
        currentKillStreak: 0,
        longestKillStreak: 0,
      });
      expect(result).toEqual(mockPlayerStats);
    });

    it('should update stats for kill event', async () => {
      const existingStats = {
        ...mockPlayerStats,
        frags: 2,
        currentKillStreak: 1,
        longestKillStreak: 2,
      };
      playerMatchStatsRepository.findOne.mockResolvedValue(existingStats);

      const updatedStats = {
        ...existingStats,
        frags: 3,
        currentKillStreak: 2,
        longestKillStreak: 2,
        favoriteWeapon: 'AK47',
        score: 1,
      };
      playerMatchStatsRepository.save.mockResolvedValue(updatedStats);

      await service.updatePlayerStats('player-1', 'match-1', 'kill', 'AK47');

      expect(existingStats.frags).toBe(3);
      expect(existingStats.currentKillStreak).toBe(2);

      expect(existingStats.score).toBe(1);
    });

    it('should update stats for death event', async () => {
      const existingStats = { ...mockPlayerStats, frags: 5, deaths: 1, currentKillStreak: 2 };
      playerMatchStatsRepository.findOne.mockResolvedValue(existingStats);

      const updatedStats = {
        ...existingStats,
        deaths: 2,
        currentKillStreak: 0,
        score: 3,
      };
      playerMatchStatsRepository.save.mockResolvedValue(updatedStats);

      await service.updatePlayerStats('player-1', 'match-1', 'death');

      expect(existingStats.deaths).toBe(2);
      expect(existingStats.currentKillStreak).toBe(0);
      expect(existingStats.score).toBe(3);
    });

    it('should update longest kill streak when current streak is higher', async () => {
      const existingStats = {
        ...mockPlayerStats,
        frags: 2,
        currentKillStreak: 2,
        longestKillStreak: 1,
      };
      playerMatchStatsRepository.findOne.mockResolvedValue(existingStats);

      const updatedStats = {
        ...existingStats,
        frags: 3,
        currentKillStreak: 3,
        longestKillStreak: 3,
      };
      playerMatchStatsRepository.save.mockResolvedValue(updatedStats);

      await service.updatePlayerStats('player-1', 'match-1', 'kill');

      expect(existingStats.longestKillStreak).toBe(3);
    });
  });

  describe('awardSpeedKiller', () => {
    it('should award speed killer to player', async () => {
      const stats = { ...mockPlayerStats, speedKillerAward: false };
      playerMatchStatsRepository.findOne.mockResolvedValue(stats);
      playerMatchStatsRepository.save.mockResolvedValue({ ...stats, speedKillerAward: true });

      await service.awardSpeedKiller('player-1', 'match-1');

      expect(playerMatchStatsRepository.findOne).toHaveBeenCalledWith({
        where: { playerId: 'player-1', matchId: 'match-1' },
      });
      expect(stats.speedKillerAward).toBe(true);
      expect(playerMatchStatsRepository.save).toHaveBeenCalledWith(stats);
    });

    it('should not fail if player stats not found', async () => {
      playerMatchStatsRepository.findOne.mockResolvedValue(null);

      await expect(service.awardSpeedKiller('player-1', 'match-1')).resolves.not.toThrow();
      expect(playerMatchStatsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('calculateMatchRankings', () => {
    it('should calculate rankings and awards correctly', async () => {
      const mockStats = [
        { ...mockPlayerStats, id: 'stats-1', frags: 10, deaths: 0, score: 10 },
        { ...mockPlayerStats, id: 'stats-2', frags: 8, deaths: 2, score: 6 },
        { ...mockPlayerStats, id: 'stats-3', frags: 5, deaths: 5, score: 0 },
      ];

      playerMatchStatsRepository.find.mockResolvedValue(mockStats);
      playerMatchStatsRepository.save.mockImplementation(stats => Promise.resolve(stats as any));

      await service.calculateMatchRankings('match-1');

      expect(playerMatchStatsRepository.find).toHaveBeenCalledWith({
        where: { matchId: 'match-1' },
        order: { score: 'DESC', frags: 'DESC' },
      });

      expect(mockStats[0].position).toBe(1);
      expect(mockStats[1].position).toBe(2);
      expect(mockStats[2].position).toBe(3);

      expect(mockStats[0].noDeathAward).toBe(true);
      expect(mockStats[1].noDeathAward).toBe(false);
      expect(mockStats[2].noDeathAward).toBe(false);

      expect(playerMatchStatsRepository.save).toHaveBeenCalledTimes(1);
    });
  });

  describe('applyFriendlyFirePenalty', () => {
    it('should apply friendly fire penalty to existing stats', async () => {
      const existingStats = {
        ...mockPlayerStats,
        frags: 5,
        deaths: 2,
        score: 3,
        currentKillStreak: 3,
        friendlyFireCount: 0,
        friendlyFirePenalty: 0,
      };
      playerMatchStatsRepository.findOne.mockResolvedValue(existingStats);
      playerMatchStatsRepository.save.mockResolvedValue({
        ...existingStats,
        frags: 5,
        friendlyFireCount: 1,
        friendlyFirePenalty: 1,
        currentKillStreak: 0,
        score: 1,
      });

      await service.applyFriendlyFirePenalty('player-1', 'match-1');

      expect(existingStats.frags).toBe(5);
      expect(existingStats.friendlyFireCount).toBe(1);
      expect(existingStats.friendlyFirePenalty).toBe(1);
      expect(existingStats.currentKillStreak).toBe(0);
      expect(existingStats.score).toBe(2);
      expect(playerMatchStatsRepository.save).toHaveBeenCalledWith(existingStats);
    });

    it('should create new stats if player has no existing stats', async () => {
      playerMatchStatsRepository.findOne.mockResolvedValue(null);
      playerMatchStatsRepository.count.mockResolvedValue(5);
      const newStats = {
        id: 'new-stats-id',
        playerId: 'player-1',
        matchId: 'match-1',
        frags: 0,
        deaths: 0,
        score: -1,
        position: 0,
        favoriteWeapon: null,
        currentKillStreak: 0,
        longestKillStreak: 0,
        noDeathAward: false,
        speedKillerAward: false,
        friendlyFireCount: 0,
        friendlyFirePenalty: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        player: null,
        match: null,
      };
      playerMatchStatsRepository.create.mockReturnValue(newStats);
      playerMatchStatsRepository.save.mockResolvedValue(newStats);

      await service.applyFriendlyFirePenalty('player-1', 'match-1');

      expect(playerMatchStatsRepository.create).toHaveBeenCalledWith({
        playerId: 'player-1',
        matchId: 'match-1',
        frags: 0,
        deaths: 0,
        score: 0,
        currentKillStreak: 0,
        longestKillStreak: 0,
        friendlyFireCount: 0,
        friendlyFirePenalty: 0,
      });
      expect(newStats.frags).toBe(0);
      expect(newStats.friendlyFireCount).toBe(1);
      expect(newStats.friendlyFirePenalty).toBe(1);
      expect(newStats.currentKillStreak).toBe(0);
      expect(newStats.score).toBe(-1);
    });

    it('should enforce 20 player limit per match', async () => {
      playerMatchStatsRepository.findOne.mockResolvedValue(null);
      playerMatchStatsRepository.count.mockResolvedValue(20);

      await expect(
        service.updatePlayerStats('player-21', 'match-1', 'kill', 'M16'),
      ).rejects.toThrow('Match match-1 has reached the maximum limit of 20 players');

      expect(playerMatchStatsRepository.count).toHaveBeenCalledWith({
        where: { matchId: 'match-1' },
      });
    });

    it('should not allow frags to go below zero', async () => {
      const existingStats = {
        ...mockPlayerStats,
        frags: 0,
        deaths: 1,
        score: -1,
        friendlyFireCount: 0,
        friendlyFirePenalty: 0,
      };
      playerMatchStatsRepository.findOne.mockResolvedValue(existingStats);
      playerMatchStatsRepository.save.mockResolvedValue(existingStats);

      await service.applyFriendlyFirePenalty('player-1', 'match-1');

      expect(existingStats.frags).toBe(0);
      expect(existingStats.friendlyFireCount).toBe(1);
      expect(existingStats.friendlyFirePenalty).toBe(1);
    });
  });

  describe('getPlayerCountInMatch', () => {
    it('should return the correct player count for a match', async () => {
      playerMatchStatsRepository.count.mockResolvedValue(15);

      const result = await service.getPlayerCountInMatch('match-1');

      expect(result).toBe(15);
      expect(playerMatchStatsRepository.count).toHaveBeenCalledWith({
        where: { matchId: 'match-1' },
      });
    });
  });
});
