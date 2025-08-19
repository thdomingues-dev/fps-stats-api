import { DataSource } from 'typeorm';
import { Logger } from '@nestjs/common';
import { Player } from '../../features/player-stats/entities/player.entity';

export class PlayerSeed {
  private static readonly logger = new Logger(PlayerSeed.name);

  static async run(dataSource: DataSource): Promise<void> {
    const playerRepository = dataSource.getRepository(Player);

    const existingPlayers = await playerRepository.count();
    if (existingPlayers > 0) {
      this.logger.log('Players already exist in the database. Skipping seed.');
      return;
    }

    const defaultPlayers = [
      'FragMaster',
      'HeadshotKing',
      'SniperElite',
      'RocketJumper',
      'SpeedRunner',
      'CampKiller',
      'NoScopeGod',
      'BoomHeadshot',
      'QuickDraw',
      'SilentAssassin',

      'Phoenix',
      'Viper',
      'Reaper',
      'Ghost',
      'Wraith',
      'Phantom',
      'Shadow',
      'Blaze',
      'Storm',
      'Titan',

      'Nemesis',
      'Striker',
      'Falcon',
      'Ranger',
      'Hunter',
    ];

    const playerData = defaultPlayers.map(name => ({ name }));
    const players = playerRepository.create(playerData);
    await playerRepository.save(players);

    this.logger.log(`Created ${defaultPlayers.length} players`);
  }
}
