import { Logger } from '@nestjs/common';
import { AppDataSource } from '../data-source';
import { TeamSeed } from './team.seed';
import { PlayerSeed } from './player.seed';
import { MatchSeed } from './match.seed';
import { PlayerTeamAssignmentSeed } from './player-team-assignment.seed';
import { PlayerMatchStatsSeed } from './player-match-stats.seed';
import { WeaponUsageSeed } from './weapon-usage.seed';

const logger = new Logger('SeedRunner');

async function runSeeds() {
  logger.log('Starting database seeding...');

  try {
    await AppDataSource.initialize();
    logger.log('Database connection established');

    await TeamSeed.run(AppDataSource);
    await PlayerSeed.run(AppDataSource);
    await MatchSeed.run(AppDataSource);
    await PlayerTeamAssignmentSeed.run(AppDataSource);
    await PlayerMatchStatsSeed.run(AppDataSource);
    await WeaponUsageSeed.run(AppDataSource);

    logger.log('Seeding completed');
  } catch (error) {
    logger.error('Error executing seeds:', error);
    process.exit(1);
  } finally {
    await AppDataSource.destroy();
    logger.log('\nDatabase connection closed');
  }
}

if (require.main === module) {
  runSeeds();
}
