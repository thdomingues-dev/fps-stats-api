import { DataSource } from 'typeorm';
import { Logger } from '@nestjs/common';
import { Team } from '../../features/team-management/entities/team.entity';
import { GAME_CONSTANTS } from '../../shared/constants';

export class TeamSeed {
  private static readonly logger = new Logger(TeamSeed.name);

  static async run(dataSource: DataSource): Promise<void> {
    const teamRepository = dataSource.getRepository(Team);

    const existingTeams = await teamRepository.count();
    if (existingTeams > 0) {
      this.logger.log('Teams already exist in the database. Skipping seed.');
      return;
    }

    const defaultTeams = [
      {
        name: 'Team Alpha',
        color: GAME_CONSTANTS.TEAM_COLORS.RED,
        description: 'Red team',
      },
      {
        name: 'Team Beta',
        color: GAME_CONSTANTS.TEAM_COLORS.BLUE,
        description: 'Blue team',
      },
      {
        name: 'Team Gamma',
        color: GAME_CONSTANTS.TEAM_COLORS.GREEN,
        description: 'Green team',
      },
      {
        name: 'Team Delta',
        color: GAME_CONSTANTS.TEAM_COLORS.YELLOW,
        description: 'Yellow team',
      },
      {
        name: 'Team Echo',
        color: GAME_CONSTANTS.TEAM_COLORS.MAGENTA,
        description: 'Magenta team',
      },
      {
        name: 'Team Foxtrot',
        color: GAME_CONSTANTS.TEAM_COLORS.CYAN,
        description: 'Cyan team',
      },
    ];

    const teams = teamRepository.create(defaultTeams);
    await teamRepository.save(teams);

    this.logger.log(`Created ${defaultTeams.length} teams`);
  }
}
