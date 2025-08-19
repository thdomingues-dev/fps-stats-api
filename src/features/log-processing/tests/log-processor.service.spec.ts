import { Test, TestingModule } from '@nestjs/testing';
import { DataSource } from 'typeorm';
import { LogProcessorService } from '../log-processor.service';
import { LogParserService, LogEvent } from '../log-parser.service';
import { MatchService } from '../../match-management/match.service';
import { PlayerStatsService } from '../../player-stats/player-stats.service';
import { TeamService } from '../../team-management/team.service';
import { GAME_CONSTANTS } from '../../../shared/constants';

describe('LogProcessorService', () => {
  let service: LogProcessorService;
  let logParserService: jest.Mocked<LogParserService>;
  let matchService: jest.Mocked<MatchService>;
  let playerStatsService: jest.Mocked<PlayerStatsService>;

  const mockPlayer = {
    id: 'player-1',
    name: 'TestPlayer',
    createdAt: new Date(),
    updatedAt: new Date(),
    matchStats: [],
  };

  const mockMatch = {
    id: 'match-internal-1',
    gameMatchId: 'match-1',
    startTime: new Date(),
    endTime: null,
    status: 'active' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
    playerStats: [],
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LogProcessorService,
        {
          provide: LogParserService,
          useValue: {
            parseLogFile: jest.fn(),
          },
        },
        {
          provide: MatchService,
          useValue: {
            createMatch: jest.fn(),
            endMatch: jest.fn(),
          },
        },
        {
          provide: PlayerStatsService,
          useValue: {
            findOrCreatePlayer: jest.fn(),
            updatePlayerStats: jest.fn(),
            calculateMatchRankings: jest.fn(),
            awardSpeedKiller: jest.fn(),
          },
        },
        {
          provide: TeamService,
          useValue: {
            arePlayersOnSameTeam: jest.fn().mockResolvedValue(false),
            autoAssignPlayersToTeams: jest.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: DataSource,
          useValue: {
            transaction: jest.fn().mockImplementation(async fn => await fn({})),
          },
        },
      ],
    }).compile();

    service = module.get<LogProcessorService>(LogProcessorService);
    logParserService = module.get(LogParserService);
    matchService = module.get(MatchService);
    playerStatsService = module.get(PlayerStatsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('processLogFile', () => {
    it('should process log file successfully', async () => {
      const mockEvents: LogEvent[] = [
        {
          timestamp: new Date('2023-01-01T10:00:00Z'),
          type: 'match_start',
          data: { matchId: 'match-1' },
        },
        {
          timestamp: new Date('2023-01-01T10:01:00Z'),
          type: 'kill',
          data: { killer: 'Player1', victim: 'Player2', weapon: 'M16', isWorldKill: false },
        },
        {
          timestamp: new Date('2023-01-01T10:10:00Z'),
          type: 'match_end',
          data: { matchId: 'match-1' },
        },
      ];

      logParserService.parseLogFile.mockResolvedValue(mockEvents);
      matchService.createMatch.mockResolvedValue(mockMatch);
      playerStatsService.findOrCreatePlayer.mockResolvedValue(mockPlayer);

      const result = await service.processLogFile('mock log content');

      expect(logParserService.parseLogFile).toHaveBeenCalledWith('mock log content');
      expect(result).toEqual({
        matchesProcessed: 1,
        eventsProcessed: 3,
      });
    });

    it('should handle errors in event processing', async () => {
      const mockEvents: LogEvent[] = [
        {
          timestamp: new Date('2023-01-01T10:00:00Z'),
          type: 'match_start',
          data: { matchId: 'match-1' },
        },
      ];

      logParserService.parseLogFile.mockResolvedValue(mockEvents);
      matchService.createMatch.mockRejectedValue(new Error('Database error'));

      const result = await service.processLogFile('mock log content');

      expect(result).toEqual({
        matchesProcessed: 0,
        eventsProcessed: 0,
      });
    });
  });

  describe('SpeedKiller Award Logic', () => {
    it('should detect speed killer award for 5 kills in 1 minute', async () => {
      const baseTime = new Date('2023-01-01T10:00:00Z');
      const killTimestamps = [
        new Date(baseTime.getTime()),
        new Date(baseTime.getTime() + 10000),
        new Date(baseTime.getTime() + 20000),
        new Date(baseTime.getTime() + 30000),
        new Date(baseTime.getTime() + 40000),
      ];

      const hasSpeedKillerAward = (service as any).hasSpeedKillerAward.bind(service);
      const result = await hasSpeedKillerAward(killTimestamps);

      expect(result).toBe(true);
    });

    it('should not detect speed killer award for 5 kills in more than 1 minute', async () => {
      const baseTime = new Date('2023-01-01T10:00:00Z');
      const killTimestamps = [
        new Date(baseTime.getTime()),
        new Date(baseTime.getTime() + 20000),
        new Date(baseTime.getTime() + 40000),
        new Date(baseTime.getTime() + 60000),
        new Date(baseTime.getTime() + 70000),
      ];

      const hasSpeedKillerAward = (service as any).hasSpeedKillerAward.bind(service);
      const result = await hasSpeedKillerAward(killTimestamps);

      expect(result).toBe(false);
    });

    it('should not detect speed killer award for less than 5 kills', async () => {
      const baseTime = new Date('2023-01-01T10:00:00Z');
      const killTimestamps = [
        new Date(baseTime.getTime()),
        new Date(baseTime.getTime() + 10000),
        new Date(baseTime.getTime() + 20000),
        new Date(baseTime.getTime() + 30000),
      ];

      const hasSpeedKillerAward = (service as any).hasSpeedKillerAward.bind(service);
      const result = await hasSpeedKillerAward(killTimestamps);

      expect(result).toBe(false);
    });

    it('should detect speed killer award for 6 kills where any 5 consecutive are within 1 minute', async () => {
      const baseTime = new Date('2023-01-01T10:00:00Z');
      const killTimestamps = [
        new Date(baseTime.getTime()),
        new Date(baseTime.getTime() + 70000),
        new Date(baseTime.getTime() + 80000),
        new Date(baseTime.getTime() + 90000),
        new Date(baseTime.getTime() + 100000),
        new Date(baseTime.getTime() + 110000),
      ];

      const hasSpeedKillerAward = (service as any).hasSpeedKillerAward.bind(service);
      const result = await hasSpeedKillerAward(killTimestamps);

      expect(result).toBe(true);
    });
  });

  describe('Kill Timestamp Tracking', () => {
    it('should track kill timestamps correctly', () => {
      const trackKillTimestamp = (service as any).trackKillTimestamp.bind(service);
      const timestamp1 = new Date('2023-01-01T10:00:00Z');
      const timestamp2 = new Date('2023-01-01T10:01:00Z');

      trackKillTimestamp('player-1', timestamp1);
      trackKillTimestamp('player-1', timestamp2);

      const playerKillTimestamps = (service as any).playerKillTimestamps;
      const timestamps = playerKillTimestamps.get('player-1');

      expect(timestamps).toHaveLength(2);
      expect(timestamps).toContain(timestamp1);
      expect(timestamps).toContain(timestamp2);
    });

    it('should cleanup old timestamps to optimize memory', () => {
      const trackKillTimestamp = (service as any).trackKillTimestamp.bind(service);
      const baseTime = new Date('2023-01-01T10:00:00Z');

      const oldTimestamp = new Date(
        baseTime.getTime() - 3 * GAME_CONSTANTS.SPEED_KILLER_TIME_WINDOW_MS,
      );
      const newTimestamp = baseTime;

      trackKillTimestamp('player-1', oldTimestamp);
      trackKillTimestamp('player-1', newTimestamp);

      const playerKillTimestamps = (service as any).playerKillTimestamps;
      const timestamps = playerKillTimestamps.get('player-1');

      expect(timestamps).toHaveLength(1);
      expect(timestamps).toContain(newTimestamp);
      expect(timestamps).not.toContain(oldTimestamp);
    });
  });

  describe('Integration Tests', () => {
    it('should process complete match with speed killer detection', async () => {
      const baseTime = new Date('2023-01-01T10:00:00Z');
      const mockEvents: LogEvent[] = [
        {
          timestamp: baseTime,
          type: 'match_start',
          data: { matchId: 'match-1' },
        },
        {
          timestamp: new Date(baseTime.getTime() + 1000),
          type: 'kill',
          data: { killer: 'SpeedPlayer', victim: 'Victim1', weapon: 'M16', isWorldKill: false },
        },
        {
          timestamp: new Date(baseTime.getTime() + 11000),
          type: 'kill',
          data: { killer: 'SpeedPlayer', victim: 'Victim2', weapon: 'M16', isWorldKill: false },
        },
        {
          timestamp: new Date(baseTime.getTime() + 21000),
          type: 'kill',
          data: { killer: 'SpeedPlayer', victim: 'Victim3', weapon: 'M16', isWorldKill: false },
        },
        {
          timestamp: new Date(baseTime.getTime() + 31000),
          type: 'kill',
          data: { killer: 'SpeedPlayer', victim: 'Victim4', weapon: 'M16', isWorldKill: false },
        },
        {
          timestamp: new Date(baseTime.getTime() + 41000),
          type: 'kill',
          data: { killer: 'SpeedPlayer', victim: 'Victim5', weapon: 'M16', isWorldKill: false },
        },
        {
          timestamp: new Date(baseTime.getTime() + 120000),
          type: 'match_end',
          data: { matchId: 'match-1' },
        },
      ];

      logParserService.parseLogFile.mockResolvedValue(mockEvents);
      matchService.createMatch.mockResolvedValue(mockMatch);
      playerStatsService.findOrCreatePlayer.mockResolvedValue(mockPlayer);

      await service.processLogFile('mock log content');

      expect(playerStatsService.awardSpeedKiller).toHaveBeenCalledWith(
        'player-1',
        'match-internal-1',
      );
    });
  });
});
