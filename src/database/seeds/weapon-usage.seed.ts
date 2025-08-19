import { DataSource, Not, IsNull } from 'typeorm';
import { Logger } from '@nestjs/common';
import { WeaponUsage } from '../../features/player-stats/entities/weapon-usage.entity';
import { PlayerMatchStats } from '../../features/player-stats/entities/player-match-stats.entity';

export class WeaponUsageSeed {
  private static readonly logger = new Logger(WeaponUsageSeed.name);

  static async run(dataSource: DataSource): Promise<void> {
    const weaponUsageRepository = dataSource.getRepository(WeaponUsage);
    const playerStatsRepository = dataSource.getRepository(PlayerMatchStats);

    const existingUsage = await weaponUsageRepository.count();
    if (existingUsage > 0) {
      this.logger.log('Weapon usage data already exists in the database. Skipping seed.');
      return;
    }

    const playerStats = await playerStatsRepository.find({
      where: { favoriteWeapon: Not(IsNull()) },
    });

    if (playerStats.length === 0) {
      this.logger.log('No player stats with favorite weapons found');
      return;
    }

    const weaponUsageData = [];

    const availableWeapons = [
      'Railgun',
      'Shotgun',
      'Rocket Launcher',
      'Machine Gun',
      'Lightning Gun',
      'Plasma Gun',
      'Grenade Launcher',
      'BFG',
    ];

    for (const stat of playerStats) {
      const favoriteWeapon = stat.favoriteWeapon;
      const totalFrags = stat.frags;

      const favoriteKills = Math.ceil(totalFrags * 0.4);
      weaponUsageData.push({
        playerId: stat.playerId,
        matchId: stat.matchId,
        weaponName: favoriteWeapon,
        killCount: favoriteKills,
      });

      let remainingKills = totalFrags - favoriteKills;

      const secondaryWeapons = availableWeapons
        .filter(w => w !== favoriteWeapon)
        .sort(() => Math.random() - 0.5)
        .slice(0, Math.min(3, Math.ceil(remainingKills / 2)));

      for (let i = 0; i < secondaryWeapons.length && remainingKills > 0; i++) {
        const isLastWeapon = i === secondaryWeapons.length - 1;
        const killsForThisWeapon = isLastWeapon
          ? remainingKills
          : Math.min(Math.ceil(remainingKills / (secondaryWeapons.length - i)), remainingKills);

        if (killsForThisWeapon > 0) {
          weaponUsageData.push({
            playerId: stat.playerId,
            matchId: stat.matchId,
            weaponName: secondaryWeapons[i],
            killCount: killsForThisWeapon,
          });

          remainingKills -= killsForThisWeapon;
        }
      }
    }

    if (weaponUsageData.length > 0) {
      const weaponUsages = weaponUsageRepository.create(weaponUsageData);
      await weaponUsageRepository.save(weaponUsages);

      this.logger.log(`Created ${weaponUsageData.length} weapon usage records`);
    } else {
      this.logger.log('No weapon usage data to create.');
    }
  }
}
