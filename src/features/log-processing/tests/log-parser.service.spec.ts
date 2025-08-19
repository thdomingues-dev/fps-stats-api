import { Test, TestingModule } from '@nestjs/testing';
import { LogParserService } from '../log-parser.service';

describe('LogParserService', () => {
  let service: LogParserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [LogParserService],
    }).compile();

    service = module.get<LogParserService>(LogParserService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('parseLogFile', () => {
    it('should parse complete log file with multiple events', async () => {
      const logContent = `
23/04/2019 15:34:22 - New match 11348965 has started
23/04/2019 15:36:04 - Roman killed Nick using M16
23/04/2019 15:36:33 - <WORLD> killed Nick by DROWN
23/04/2019 15:39:22 - Match 11348965 has ended
      `.trim();

      const result = await service.parseLogFile(logContent);

      expect(result).toHaveLength(4);

      expect(result[0]).toEqual({
        timestamp: new Date('2019-04-23T19:34:22.000Z'),
        type: 'match_start',
        data: { matchId: '11348965' },
      });

      expect(result[1]).toEqual({
        timestamp: new Date('2019-04-23T19:36:04.000Z'),
        type: 'kill',
        data: { killer: 'Roman', victim: 'Nick', weapon: 'M16', isWorldKill: false },
      });

      expect(result[2]).toEqual({
        timestamp: new Date('2019-04-23T19:36:33.000Z'),
        type: 'death',
        data: { killer: null, victim: 'Nick', cause: 'DROWN', isWorldDeath: true },
      });

      expect(result[3]).toEqual({
        timestamp: new Date('2019-04-23T19:39:22.000Z'),
        type: 'match_end',
        data: { matchId: '11348965' },
      });
    });

    it('should skip empty lines and invalid formats', async () => {
      const logContent = `
23/04/2019 15:34:22 - New match 11348965 has started

Invalid line without timestamp
23/04/2019 15:36:04 - Roman killed Nick using M16
      `.trim();

      const result = await service.parseLogFile(logContent);

      expect(result).toHaveLength(2);
      expect(result[0].type).toBe('match_start');
      expect(result[1].type).toBe('kill');
    });

    it('should handle different timestamp formats', async () => {
      const logContent = `
23/04/2019 15:34:22 - New match 11348965 has started
24/12/2020 09:05:15 - Roman killed Nick using M16
      `.trim();

      const result = await service.parseLogFile(logContent);

      expect(result).toHaveLength(2);
      expect(result[0].timestamp).toEqual(new Date('2019-04-23T19:34:22.000Z'));
      expect(result[1].timestamp).toEqual(new Date('2020-12-24T13:05:15.000Z'));
    });
  });

  describe('parseMatchStart', () => {
    it('should parse match start event correctly', () => {
      const content = 'New match 11348965 has started';
      const timestamp = new Date('2019-04-23T15:34:22.000Z');

      const parseMatchStart = (service as any).parseMatchStart.bind(service);
      const result = parseMatchStart(timestamp, content);

      expect(result).toEqual({
        timestamp,
        type: 'match_start',
        data: { matchId: '11348965' },
      });
    });

    it('should handle different match start formats', () => {
      const content = 'New match 123456 has started';
      const timestamp = new Date('2019-04-23T15:34:22.000Z');

      const parseMatchStart = (service as any).parseMatchStart.bind(service);
      const result = parseMatchStart(timestamp, content);

      expect(result).toEqual({
        timestamp,
        type: 'match_start',
        data: { matchId: '123456' },
      });
    });
  });

  describe('parseMatchEnd', () => {
    it('should parse match end event correctly', () => {
      const content = 'Match 11348965 has ended';
      const timestamp = new Date('2019-04-23T15:39:22.000Z');

      const parseMatchEnd = (service as any).parseMatchEnd.bind(service);
      const result = parseMatchEnd(timestamp, content);

      expect(result).toEqual({
        timestamp,
        type: 'match_end',
        data: { matchId: '11348965' },
      });
    });
  });

  describe('parseKillEvent', () => {
    it('should parse normal kill event correctly', () => {
      const content = 'Roman killed Nick using M16';
      const timestamp = new Date('2019-04-23T15:36:04.000Z');

      const parseKillEvent = (service as any).parseKillEvent.bind(service);
      const result = parseKillEvent(timestamp, content);

      expect(result).toEqual({
        timestamp,
        type: 'kill',
        data: {
          killer: 'Roman',
          victim: 'Nick',
          weapon: 'M16',
          isWorldKill: false,
        },
      });
    });

    it('should parse kill with different weapons', () => {
      const content = 'Player1 killed Player2 using AK47';
      const timestamp = new Date('2019-04-23T15:36:04.000Z');

      const parseKillEvent = (service as any).parseKillEvent.bind(service);
      const result = parseKillEvent(timestamp, content);

      expect(result.data.weapon).toBe('AK47');
    });

    it('should handle names with spaces and special characters', () => {
      const content = 'Player Name With Spaces killed Another_Player using Sniper Rifle';
      const timestamp = new Date('2019-04-23T15:36:04.000Z');

      const parseKillEvent = (service as any).parseKillEvent.bind(service);
      const result = parseKillEvent(timestamp, content);

      expect(result.data.killer).toBe('Player Name With Spaces');
      expect(result.data.victim).toBe('Another_Player');
      expect(result.data.weapon).toBe('Sniper Rifle');
    });
  });

  describe('parseDeathEvent', () => {
    it('should parse world death event correctly', () => {
      const content = '<WORLD> killed Nick by DROWN';
      const timestamp = new Date('2019-04-23T15:36:33.000Z');

      const parseDeathEvent = (service as any).parseDeathEvent.bind(service);
      const result = parseDeathEvent(timestamp, content);

      expect(result).toEqual({
        timestamp,
        type: 'death',
        data: {
          killer: null,
          victim: 'Nick',
          cause: 'DROWN',
          isWorldDeath: true,
        },
      });
    });

    it('should parse different death causes', () => {
      const content = '<WORLD> killed Player1 by FALL';
      const timestamp = new Date('2019-04-23T15:36:33.000Z');

      const parseDeathEvent = (service as any).parseDeathEvent.bind(service);
      const result = parseDeathEvent(timestamp, content);

      expect(result.data.cause).toBe('FALL');
    });

    it('should handle non-world death events', () => {
      const content = 'Roman killed Nick by EXPLOSION';
      const timestamp = new Date('2019-04-23T15:36:33.000Z');

      const parseDeathEvent = (service as any).parseDeathEvent.bind(service);
      const result = parseDeathEvent(timestamp, content);

      expect(result).toEqual({
        timestamp,
        type: 'death',
        data: {
          killer: 'Roman',
          victim: 'Nick',
          cause: 'EXPLOSION',
          isWorldDeath: false,
        },
      });
    });
  });

  describe('parseTimestamp', () => {
    it('should parse valid timestamp correctly', () => {
      const timestampStr = '23/04/2019 15:34:22';

      const parseTimestamp = (service as any).parseTimestamp.bind(service);
      const result = parseTimestamp(timestampStr);

      expect(result).toEqual(new Date('2019-04-23T19:34:22.000Z'));
    });

    it('should handle different date formats', () => {
      const timestampStr = '01/12/2020 09:05:15';

      const parseTimestamp = (service as any).parseTimestamp.bind(service);
      const result = parseTimestamp(timestampStr);

      expect(result).toEqual(new Date('2020-12-01T13:05:15.000Z'));
    });
  });

  describe('Error Handling', () => {
    it('should return null for invalid log line format', () => {
      const parseLine = (service as any).parseLine.bind(service);
      const result = parseLine('Invalid line without proper format');

      expect(result).toBeNull();
    });

    it('should return null for empty lines', () => {
      const parseLine = (service as any).parseLine.bind(service);
      const result = parseLine('   ');

      expect(result).toBeNull();
    });

    it('should return null for unrecognized event types', () => {
      const parseLine = (service as any).parseLine.bind(service);
      const result = parseLine('23/04/2019 15:34:22 - Unknown event type');

      expect(result).toBeNull();
    });
  });

  describe('Edge Cases', () => {
    it('should handle log with only whitespace', async () => {
      const logContent = '   \n\n   \t   ';

      const result = await service.parseLogFile(logContent);

      expect(result).toEqual([]);
    });

    it('should handle malformed kill events gracefully', () => {
      const parseLine = (service as any).parseLine.bind(service);
      const result = parseLine('23/04/2019 15:34:22 - malformed kill event');

      expect(result).toBeNull();
    });

    it('should handle malformed death events gracefully', () => {
      const parseLine = (service as any).parseLine.bind(service);
      const result = parseLine('23/04/2019 15:34:22 - malformed death event');

      expect(result).toBeNull();
    });
  });
});
