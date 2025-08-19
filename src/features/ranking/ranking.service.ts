import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Match } from '../match-management/match.entity';
import { PlayerMatchStats } from '../player-stats/entities/player-match-stats.entity';
import { Player } from '../player-stats/entities/player.entity';

@Injectable()
export class RankingService {
  constructor(
    @InjectRepository(Match)
    private readonly matchRepository: Repository<Match>,
    @InjectRepository(PlayerMatchStats)
    private readonly playerMatchStatsRepository: Repository<PlayerMatchStats>,
    @InjectRepository(Player)
    private readonly playerRepository: Repository<Player>,
  ) {}

  async getMatchRanking(matchId: string) {
    const match = await this.matchRepository.findOne({ where: { id: matchId } });
    if (!match) {
      throw new NotFoundException(`Match with ID ${matchId} not found`);
    }

    const playerStats = await this.playerMatchStatsRepository.find({
      where: { matchId },
      relations: ['player'],
      order: { position: 'ASC' },
    });

    const ranking = playerStats.map(stat => ({
      playerName: stat.player.name,
      position: stat.position,
      frags: stat.frags,
      deaths: stat.deaths,
      score: stat.score,
      favoriteWeapon: stat.favoriteWeapon,
      longestKillStreak: stat.longestKillStreak,
      currentKillStreak: stat.currentKillStreak,
      noDeathAward: stat.noDeathAward,
      speedKillerAward: stat.speedKillerAward,
      friendlyFireCount: stat.friendlyFireCount,
      friendlyFirePenalty: stat.friendlyFirePenalty,
    }));

    const duration = match.endTime
      ? Math.round((match.endTime.getTime() - match.startTime.getTime()) / (1000 * 60))
      : undefined;

    return {
      matchId: match.id,
      gameMatchId: match.gameMatchId,
      startTime: match.startTime,
      endTime: match.endTime,
      status: match.status,
      duration,
      ranking,
      totalKills: playerStats.reduce((sum, stat) => sum + stat.frags, 0),
      totalDeaths: playerStats.reduce((sum, stat) => sum + stat.deaths, 0),
    };
  }

  async getMatchRankingByGameId(gameMatchId: string) {
    const match = await this.matchRepository.findOne({ where: { gameMatchId } });
    if (!match) {
      throw new NotFoundException(`Match with Game ID ${gameMatchId} not found`);
    }
    return this.getMatchRanking(match.id);
  }

  async getAllMatches() {
    const matches = await this.matchRepository.find({
      relations: ['playerStats', 'playerStats.player'],
      order: { startTime: 'DESC' },
    });

    return matches.map(match => {
      const ranking = match.playerStats
        .sort((a, b) => a.position - b.position)
        .map(stat => ({
          playerName: stat.player.name,
          position: stat.position,
          frags: stat.frags,
          deaths: stat.deaths,
          score: stat.score,
          favoriteWeapon: stat.favoriteWeapon,
          longestKillStreak: stat.longestKillStreak,
          currentKillStreak: stat.currentKillStreak,
          noDeathAward: stat.noDeathAward,
          speedKillerAward: stat.speedKillerAward,
          friendlyFireCount: stat.friendlyFireCount,
          friendlyFirePenalty: stat.friendlyFirePenalty,
        }));

      const duration = match.endTime
        ? Math.round((match.endTime.getTime() - match.startTime.getTime()) / (1000 * 60))
        : undefined;

      return {
        matchId: match.id,
        gameMatchId: match.gameMatchId,
        startTime: match.startTime,
        endTime: match.endTime,
        status: match.status,
        duration,
        ranking,
        totalKills: match.playerStats.reduce((sum, stat) => sum + stat.frags, 0),
        totalDeaths: match.playerStats.reduce((sum, stat) => sum + stat.deaths, 0),
      };
    });
  }

  async getGlobalRanking() {
    const players = await this.playerRepository.find({
      relations: ['matchStats'],
      select: ['id', 'name'],
    });

    const globalPlayerStats = players.map(player => {
      const stats = player.matchStats;
      if (stats.length === 0) {
        return this.createEmptyPlayerStats(player.name);
      }

      const metrics = stats.reduce(
        (acc, stat) => {
          acc.totalFrags += stat.frags;
          acc.totalDeaths += stat.deaths;
          acc.totalScore += stat.score;
          acc.wins += stat.position === 1 ? 1 : 0;
          acc.noDeathAwards += stat.noDeathAward ? 1 : 0;
          acc.speedKillerAwards += stat.speedKillerAward ? 1 : 0;
          acc.totalFriendlyFire += stat.friendlyFireCount || 0;
          acc.totalFriendlyFirePenalty += stat.friendlyFirePenalty || 0;
          acc.bestKillStreak = Math.max(acc.bestKillStreak, stat.longestKillStreak);

          if (stat.favoriteWeapon) acc.weapons.push(stat.favoriteWeapon);

          return acc;
        },
        {
          totalFrags: 0,
          totalDeaths: 0,
          totalScore: 0,
          wins: 0,
          noDeathAwards: 0,
          speedKillerAwards: 0,
          totalFriendlyFire: 0,
          totalFriendlyFirePenalty: 0,
          bestKillStreak: 0,
          weapons: [],
        },
      );

      const matchesPlayed = stats.length;
      const winRate = matchesPlayed > 0 ? (metrics.wins / matchesPlayed) * 100 : 0;
      const kdRatio =
        metrics.totalDeaths > 0 ? metrics.totalFrags / metrics.totalDeaths : metrics.totalFrags;

      return {
        playerName: player.name,
        totalFrags: metrics.totalFrags,
        totalDeaths: metrics.totalDeaths,
        totalScore: metrics.totalScore,
        matchesPlayed,
        wins: metrics.wins,
        winRate: Math.round(winRate * 100) / 100,
        kdRatio: Math.round(kdRatio * 100) / 100,
        avgFragsPerMatch: Math.round((metrics.totalFrags / matchesPlayed || 0) * 100) / 100,
        avgDeathsPerMatch: Math.round((metrics.totalDeaths / matchesPlayed || 0) * 100) / 100,
        bestKillStreak: metrics.bestKillStreak,
        noDeathAwards: metrics.noDeathAwards,
        speedKillerAwards: metrics.speedKillerAwards,
        totalFriendlyFire: metrics.totalFriendlyFire,
        totalFriendlyFirePenalty: metrics.totalFriendlyFirePenalty,
        friendlyFireRate:
          Math.round((metrics.totalFriendlyFire / metrics.totalFrags || 0) * 10000) / 100,
        mostUsedWeapon: this.getMostFrequent(metrics.weapons),
      };
    });

    globalPlayerStats.sort((a, b) => b.totalScore - a.totalScore);
    globalPlayerStats.forEach((player, index) => {
      (player as any).position = index + 1;
    });

    return {
      ranking: globalPlayerStats,
      totalPlayers: globalPlayerStats.length,
      totalMatches: await this.matchRepository.count(),
      lastUpdated: new Date(),
    };
  }

  private createEmptyPlayerStats(playerName: string) {
    return {
      playerName,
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
      totalFriendlyFire: 0,
      totalFriendlyFirePenalty: 0,
      friendlyFireRate: 0,
      mostUsedWeapon: null,
    };
  }

  async getGeneralStats() {
    const totalMatches = await this.matchRepository.count();
    const totalPlayers = await this.playerRepository.count();

    const statsResult = await this.playerMatchStatsRepository
      .createQueryBuilder('stats')
      .select('SUM(stats.frags)', 'totalKills')
      .addSelect('SUM(stats.deaths)', 'totalDeaths')
      .getRawOne();

    const totalKills = parseInt(statsResult?.totalKills) || 0;
    const totalDeaths = parseInt(statsResult?.totalDeaths) || 0;

    const finishedMatches = await this.matchRepository.count({ where: { status: 'finished' } });
    const activeMatches = await this.matchRepository.count({ where: { status: 'active' } });

    return {
      totalMatches,
      finishedMatches,
      activeMatches,
      totalPlayers,
      totalKills,
      totalDeaths,
    };
  }

  private getMostFrequent<T>(arr: T[]): T | undefined {
    if (arr.length === 0) return undefined;

    const counts = new Map<T, number>();
    let maxCount = 0;
    let mostFrequent: T | undefined;

    for (const item of arr) {
      const count = (counts.get(item) || 0) + 1;
      counts.set(item, count);

      if (count > maxCount) {
        maxCount = count;
        mostFrequent = item;
      }
    }

    return mostFrequent;
  }
}
