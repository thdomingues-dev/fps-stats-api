import { Injectable, Logger } from '@nestjs/common';
import { LOG_PATTERNS, GAME_CONSTANTS } from '../../shared/constants';
import { InvalidLogFormatException } from '../../shared/exceptions';

export interface LogEvent {
  timestamp: Date;
  type: 'match_start' | 'match_end' | 'kill' | 'death';
  data: any;
}

@Injectable()
export class LogParserService {
  private readonly logger = new Logger(LogParserService.name);

  async parseLogFile(content: string): Promise<LogEvent[]> {
    const lines = content.split('\n').filter(line => line.trim());
    const events: LogEvent[] = [];

    for (const line of lines) {
      const event = this.parseLine(line);
      if (event) {
        events.push(event);
      }
    }
    return events;
  }

  private parseLine(line: string): LogEvent | null {
    const trimmedLine = line.trim();
    if (!trimmedLine) return null;

    const match = trimmedLine.match(LOG_PATTERNS.TIMESTAMP);
    if (!match) {
      this.logger.warn(`Invalid log line format: ${trimmedLine}`);
      return null;
    }

    const [, timestampStr, content] = match;
    const timestamp = this.parseTimestamp(timestampStr);

    if (content.includes('New match') && content.includes('has started')) {
      return this.parseMatchStart(timestamp, content);
    }

    if (content.includes('Match') && content.includes('has ended')) {
      return this.parseMatchEnd(timestamp, content);
    }

    if (content.includes('killed') && content.includes('using')) {
      return this.parseKillEvent(timestamp, content);
    }

    if (content.includes('killed') && content.includes('by')) {
      return this.parseDeathEvent(timestamp, content);
    }

    return null;
  }

  private parseTimestamp(timestampStr: string): Date {
    const [datePart, timePart] = timestampStr.split(' ');
    const [day, month, year] = datePart.split('/');
    const [hour, minute, second] = timePart.split(':');

    return new Date(
      parseInt(year),
      parseInt(month) - 1,
      parseInt(day),
      parseInt(hour),
      parseInt(minute),
      parseInt(second),
    );
  }

  private parseMatchStart(timestamp: Date, content: string): LogEvent {
    const match = content.match(LOG_PATTERNS.MATCH_START);
    if (!match) throw new InvalidLogFormatException(content);
    return { timestamp, type: 'match_start', data: { matchId: match[1] } };
  }

  private parseMatchEnd(timestamp: Date, content: string): LogEvent {
    const match = content.match(LOG_PATTERNS.MATCH_END);
    if (!match) throw new InvalidLogFormatException(content);
    return { timestamp, type: 'match_end', data: { matchId: match[1] } };
  }

  private parseKillEvent(timestamp: Date, content: string): LogEvent {
    const match = content.match(LOG_PATTERNS.KILL);
    if (!match) throw new InvalidLogFormatException(content);
    const [, killer, victim, weapon] = match;
    const isWorldKill = killer.includes(GAME_CONSTANTS.WORLD_KILLER);
    return {
      timestamp,
      type: 'kill',
      data: {
        killer: isWorldKill ? null : killer.trim(),
        victim: victim.trim(),
        weapon: weapon.trim(),
        isWorldKill,
      },
    };
  }

  private parseDeathEvent(timestamp: Date, content: string): LogEvent {
    const match = content.match(LOG_PATTERNS.DEATH);
    if (!match) throw new InvalidLogFormatException(content);
    const [, killer, victim, cause] = match;
    const isWorldDeath = killer.includes(GAME_CONSTANTS.WORLD_KILLER);
    return {
      timestamp,
      type: 'death',
      data: {
        victim: victim.trim(),
        killer: isWorldDeath ? null : killer.trim(),
        cause: cause.trim(),
        isWorldDeath,
      },
    };
  }
}
