import { DataSource } from 'typeorm';
import { Logger } from '@nestjs/common';
import { PlayerMatchStats } from '../../features/player-stats/entities/player-match-stats.entity';
import { Player } from '../../features/player-stats/entities/player.entity';
import { Match } from '../../features/match-management/match.entity';

export class PlayerMatchStatsSeed {
  private static readonly logger = new Logger(PlayerMatchStatsSeed.name);

  static async run(dataSource: DataSource): Promise<void> {
    const playerMatchStatsRepository = dataSource.getRepository(PlayerMatchStats);
    const playerRepository = dataSource.getRepository(Player);
    const matchRepository = dataSource.getRepository(Match);

    const existingStats = await playerMatchStatsRepository.count();
    if (existingStats > 0) {
      this.logger.log('Player match stats already exist in the database. Skipping seed.');
      return;
    }

    const players = await playerRepository.find();
    const matches = await matchRepository.find();

    if (players.length === 0 || matches.length === 0) {
      this.logger.log('No players or matches. Execute the other seeds first.');
      return;
    }

    const match1 = matches.find(m => m.gameMatchId === 'MATCH_2024_001');
    if (match1) {
      const match1Stats = [
        {
          playerId: players[0]?.id,
          matchId: match1.id,
          frags: 25,
          deaths: 5,
          score: 25,
          position: 1,
          favoriteWeapon: 'Railgun',
          longestKillStreak: 8,
          currentKillStreak: 0,
          noDeathAward: false,
          speedKillerAward: true,
          friendlyFireCount: 0,
          friendlyFirePenalty: 0,
        },
        {
          playerId: players[1]?.id,
          matchId: match1.id,
          frags: 18,
          deaths: 0,
          score: 18,
          position: 2,
          favoriteWeapon: 'Shotgun',
          longestKillStreak: 18,
          currentKillStreak: 0,
          noDeathAward: true,
          speedKillerAward: false,
          friendlyFireCount: 0,
          friendlyFirePenalty: 0,
        },
        {
          playerId: players[2]?.id,
          matchId: match1.id,
          frags: 15,
          deaths: 8,
          score: 15,
          position: 3,
          favoriteWeapon: 'Rocket Launcher',
          longestKillStreak: 6,
          currentKillStreak: 0,
          noDeathAward: false,
          speedKillerAward: false,
          friendlyFireCount: 2,
          friendlyFirePenalty: -2,
        },
      ];

      for (const statData of match1Stats) {
        if (statData.playerId) {
          const stat = playerMatchStatsRepository.create(statData);
          await playerMatchStatsRepository.save(stat);
        }
      }
    }

    const match2 = matches.find(m => m.gameMatchId === 'MATCH_2024_002');
    if (match2) {
      const match2Stats = [
        {
          playerId: players[3]?.id,
          matchId: match2.id,
          frags: 12,
          deaths: 7,
          score: 12,
          position: 1,
          favoriteWeapon: 'Machine Gun',
          longestKillStreak: 4,
          currentKillStreak: 0,
          noDeathAward: false,
          speedKillerAward: false,
          friendlyFireCount: 1,
          friendlyFirePenalty: -1,
        },
        {
          playerId: players[4]?.id,
          matchId: match2.id,
          frags: 11,
          deaths: 9,
          score: 11,
          position: 2,
          favoriteWeapon: 'Shotgun',
          longestKillStreak: 5,
          currentKillStreak: 0,
          noDeathAward: false,
          speedKillerAward: true,
          friendlyFireCount: 0,
          friendlyFirePenalty: 0,
        },
      ];

      for (const statData of match2Stats) {
        if (statData.playerId) {
          const stat = playerMatchStatsRepository.create(statData);
          await playerMatchStatsRepository.save(stat);
        }
      }
    }

    const activeMatch = matches.find(m => m.gameMatchId === 'MATCH_2024_004');
    if (activeMatch) {
      const activeStats = [
        {
          playerId: players[5]?.id,
          matchId: activeMatch.id,
          frags: 8,
          deaths: 3,
          score: 8,
          position: 1,
          favoriteWeapon: 'Railgun',
          longestKillStreak: 5,
          currentKillStreak: 2,
          noDeathAward: false,
          speedKillerAward: false,
          friendlyFireCount: 0,
          friendlyFirePenalty: 0,
        },
        {
          playerId: players[6]?.id,
          matchId: activeMatch.id,
          frags: 6,
          deaths: 5,
          score: 6,
          position: 2,
          favoriteWeapon: 'Lightning Gun',
          longestKillStreak: 3,
          currentKillStreak: 0,
          noDeathAward: false,
          speedKillerAward: false,
          friendlyFireCount: 0,
          friendlyFirePenalty: 0,
        },
      ];

      for (const statData of activeStats) {
        if (statData.playerId) {
          const stat = playerMatchStatsRepository.create(statData);
          await playerMatchStatsRepository.save(stat);
        }
      }
    }

    this.logger.log('Player match stats created');
  }
}
