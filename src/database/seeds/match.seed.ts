import { DataSource } from 'typeorm';
import { Logger } from '@nestjs/common';
import { Match } from '../../features/match-management/match.entity';

export class MatchSeed {
  private static readonly logger = new Logger(MatchSeed.name);

  static async run(dataSource: DataSource): Promise<void> {
    const matchRepository = dataSource.getRepository(Match);

    const existingMatches = await matchRepository.count();
    if (existingMatches > 0) {
      this.logger.log('Matches already exist in the database. Skipping match seed.');
      return;
    }

    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const defaultMatches = [
      {
        gameMatchId: 'MATCH_2024_001',
        startTime: oneWeekAgo,
        endTime: new Date(oneWeekAgo.getTime() + 15 * 60 * 1000),
        status: 'finished' as const,
      },
      {
        gameMatchId: 'MATCH_2024_002',
        startTime: threeDaysAgo,
        endTime: new Date(threeDaysAgo.getTime() + 22 * 60 * 1000),
        status: 'finished' as const,
      },
      {
        gameMatchId: 'MATCH_2024_003',
        startTime: twoHoursAgo,
        endTime: new Date(twoHoursAgo.getTime() + 18 * 60 * 1000),
        status: 'finished' as const,
      },
      {
        gameMatchId: 'MATCH_2024_004',
        startTime: oneHourAgo,
        endTime: null,
        status: 'active' as const,
      },
      {
        gameMatchId: 'MATCH_2024_005',
        startTime: new Date(now.getTime() - 30 * 60 * 1000),
        endTime: new Date(now.getTime() - 25 * 60 * 1000),
        status: 'finished' as const,
      },
      {
        gameMatchId: 'MATCH_2024_006',
        startTime: new Date(now.getTime() - 45 * 60 * 1000),
        endTime: new Date(now.getTime() - 30 * 60 * 1000),
        status: 'finished' as const,
      },
    ];

    const matches = matchRepository.create(defaultMatches);
    await matchRepository.save(matches);

    this.logger.log(`Created ${defaultMatches.length} matches`);
  }
}
