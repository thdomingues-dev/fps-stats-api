import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { LogParserService, LogEvent } from './log-parser.service';
import { MatchService } from '../match-management/match.service';
import { PlayerStatsService } from '../player-stats/player-stats.service';
import { TeamService } from '../team-management/team.service';
import { GAME_CONSTANTS } from '../../shared/constants';

@Injectable()
export class LogProcessorService {
  private readonly logger = new Logger(LogProcessorService.name);
  private readonly currentMatches = new Map<string, string>();
  private readonly playerKillTimestamps = new Map<string, Date[]>();
  private readonly teamsAssigned = new Set<string>();

  constructor(
    private readonly logParserService: LogParserService,
    private readonly matchService: MatchService,
    private readonly playerStatsService: PlayerStatsService,
    private readonly teamService: TeamService,
    private readonly dataSource: DataSource,
  ) {}

  async processLogFile(content: string): Promise<{
    matchesProcessed: number;
    eventsProcessed: number;
  }> {
    const events = await this.logParserService.parseLogFile(content);
    let matchesProcessed = 0;
    let eventsProcessed = 0;

    await this.dataSource.transaction(async _manager => {
      for (const event of events) {
        try {
          await this.processEvent(event);
          eventsProcessed++;
          if (event.type === 'match_start') {
            matchesProcessed++;
          }
        } catch (error) {
          this.logger.error(`Failed to process event: ${JSON.stringify(event)}`, error);
        }
      }
    });

    return { matchesProcessed, eventsProcessed };
  }

  private async processEvent(event: LogEvent): Promise<void> {
    switch (event.type) {
      case 'match_start':
        await this.processMatchStart(event);
        break;
      case 'match_end':
        await this.processMatchEnd(event);
        break;
      case 'kill':
        await this.processKill(event);
        break;
      case 'death':
        await this.processDeath(event);
        break;
    }
  }

  private async processMatchStart(event: LogEvent): Promise<void> {
    const { matchId } = event.data;
    const match = await this.matchService.createMatch(matchId, event.timestamp);
    this.currentMatches.set(matchId, match.id);

    this.playerKillTimestamps.clear();

    this.logger.log(`Started match: ${matchId}`);
  }

  private async processMatchEnd(event: LogEvent): Promise<void> {
    const { matchId } = event.data;
    const internalMatchId = this.currentMatches.get(matchId);

    if (internalMatchId) {
      await this.matchService.endMatch(internalMatchId, event.timestamp);

      await this.checkSpeedKillerAwards(internalMatchId);

      await this.playerStatsService.calculateMatchRankings(internalMatchId);
      this.currentMatches.delete(matchId);
      this.teamsAssigned.delete(internalMatchId);

      this.playerKillTimestamps.clear();

      this.logger.log(`Ended match: ${matchId}`);
    }
  }

  private async processKill(event: LogEvent): Promise<void> {
    const { killer, victim, weapon, isWorldKill } = event.data;
    const currentMatchId = this.getCurrentMatchId();

    if (!currentMatchId) return;

    if (!isWorldKill && killer) {
      const killerPlayer = await this.playerStatsService.findOrCreatePlayer(killer);
      const victimPlayer = await this.playerStatsService.findOrCreatePlayer(victim);

      await this.teamService.autoAssignPlayersToTeams(currentMatchId, [
        killerPlayer.id,
        victimPlayer.id,
      ]);

      const isFriendlyFire = await this.teamService.arePlayersOnSameTeam(
        killerPlayer.id,
        victimPlayer.id,
        currentMatchId,
      );

      if (isFriendlyFire) {
        await this.playerStatsService.applyFriendlyFirePenalty(killerPlayer.id, currentMatchId);
      } else {
        await this.playerStatsService.updatePlayerStats(
          killerPlayer.id,
          currentMatchId,
          'kill',
          weapon,
        );

        this.trackKillTimestamp(killerPlayer.id, event.timestamp);
      }

      const victimPlayer2 = await this.playerStatsService.findOrCreatePlayer(victim);
      await this.playerStatsService.updatePlayerStats(victimPlayer2.id, currentMatchId, 'death');
    } else {
      const victimPlayer = await this.playerStatsService.findOrCreatePlayer(victim);
      await this.playerStatsService.updatePlayerStats(victimPlayer.id, currentMatchId, 'death');
    }
  }

  private async processDeath(_event: LogEvent): Promise<void> {}

  private getCurrentMatchId(): string | null {
    const values = Array.from(this.currentMatches.values());
    return values.length > 0 ? values[values.length - 1] : null;
  }

  private trackKillTimestamp(playerId: string, timestamp: Date): void {
    if (!this.playerKillTimestamps.has(playerId)) {
      this.playerKillTimestamps.set(playerId, []);
    }

    const timestamps = this.playerKillTimestamps.get(playerId)!;
    timestamps.push(timestamp);

    const twoMinutesAgo = new Date(
      timestamp.getTime() - 2 * GAME_CONSTANTS.SPEED_KILLER_TIME_WINDOW_MS,
    );
    const filteredTimestamps = timestamps.filter(ts => ts > twoMinutesAgo);
    this.playerKillTimestamps.set(playerId, filteredTimestamps);
  }

  private async checkSpeedKillerAwards(matchId: string): Promise<void> {
    for (const [playerId, timestamps] of this.playerKillTimestamps.entries()) {
      if (await this.hasSpeedKillerAward(timestamps)) {
        await this.playerStatsService.awardSpeedKiller(playerId, matchId);
      }
    }
  }

  private async hasSpeedKillerAward(timestamps: Date[]): Promise<boolean> {
    if (timestamps.length < GAME_CONSTANTS.SPEED_KILLER_REQUIRED_FRAGS) {
      return false;
    }

    const sortedTimestamps = [...timestamps].sort((a, b) => a.getTime() - b.getTime());

    const totalSpan =
      sortedTimestamps[sortedTimestamps.length - 1].getTime() - sortedTimestamps[0].getTime();
    if (
      totalSpan <= GAME_CONSTANTS.SPEED_KILLER_TIME_WINDOW_MS &&
      sortedTimestamps.length >= GAME_CONSTANTS.SPEED_KILLER_REQUIRED_FRAGS
    ) {
      return true;
    }

    for (
      let i = 0;
      i <= sortedTimestamps.length - GAME_CONSTANTS.SPEED_KILLER_REQUIRED_FRAGS;
      i++
    ) {
      const startTime = sortedTimestamps[i];
      const endTime = sortedTimestamps[i + GAME_CONSTANTS.SPEED_KILLER_REQUIRED_FRAGS - 1];

      const timeDiff = endTime.getTime() - startTime.getTime();

      if (timeDiff <= GAME_CONSTANTS.SPEED_KILLER_TIME_WINDOW_MS) {
        return true;
      }
    }

    return false;
  }
}
