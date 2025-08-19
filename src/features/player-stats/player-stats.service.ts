import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from './entities/player.entity';
import { PlayerMatchStats } from './entities/player-match-stats.entity';
import { WeaponUsage } from './entities/weapon-usage.entity';
import { GAME_CONSTANTS } from '../../shared/constants';

@Injectable()
export class PlayerStatsService {
  private readonly logger = new Logger(PlayerStatsService.name);

  constructor(
    @InjectRepository(Player)
    private readonly playerRepository: Repository<Player>,
    @InjectRepository(PlayerMatchStats)
    private readonly playerMatchStatsRepository: Repository<PlayerMatchStats>,
    @InjectRepository(WeaponUsage)
    private readonly weaponUsageRepository: Repository<WeaponUsage>,
  ) {}

  async findOrCreatePlayer(name: string): Promise<Player> {
    let player = await this.playerRepository.findOne({ where: { name } });
    if (!player) {
      player = this.playerRepository.create({ name });
      player = await this.playerRepository.save(player);
    }
    return player;
  }

  async updatePlayerStats(
    playerId: string,
    matchId: string,
    type: 'kill' | 'death',
    weapon?: string,
  ): Promise<PlayerMatchStats> {
    let stats = await this.playerMatchStatsRepository.findOne({
      where: { playerId, matchId },
    });

    if (!stats) {
      await this.validatePlayerLimit(matchId);

      stats = this.playerMatchStatsRepository.create({
        playerId,
        matchId,
        frags: 0,
        deaths: 0,
        score: 0,
        currentKillStreak: 0,
        longestKillStreak: 0,
      });
    }

    if (type === 'kill') {
      stats.frags += 1;
      stats.currentKillStreak += 1;
      if (stats.currentKillStreak > stats.longestKillStreak) {
        stats.longestKillStreak = stats.currentKillStreak;
      }

      if (weapon) {
        await this.trackWeaponUsage(playerId, matchId, weapon);
      }
    } else if (type === 'death') {
      stats.deaths += 1;
      stats.currentKillStreak = 0;
    }

    stats.score = stats.frags - stats.deaths - (stats.friendlyFirePenalty || 0);
    return this.playerMatchStatsRepository.save(stats);
  }

  async getPlayerMatchStats(playerId?: string, matchId?: string): Promise<PlayerMatchStats[]> {
    const where: any = {};
    if (playerId) where.playerId = playerId;
    if (matchId) where.matchId = matchId;

    return this.playerMatchStatsRepository.find({
      where,
      relations: ['player'],
      order: { score: 'DESC' },
    });
  }

  async calculateMatchRankings(matchId: string): Promise<void> {
    const stats = await this.playerMatchStatsRepository.find({
      where: { matchId },
      order: { score: 'DESC', frags: 'DESC' },
    });

    for (let i = 0; i < stats.length; i++) {
      stats[i].position = i + 1;

      if (stats[i].position === 1 && stats[i].deaths === 0) {
        stats[i].noDeathAward = true;
      }

      if (stats[i].position === 1) {
        stats[i].favoriteWeapon = await this.calculateFavoriteWeapon(stats[i].playerId, matchId);
      }
    }

    await this.playerMatchStatsRepository.save(stats);
  }

  async awardSpeedKiller(playerId: string, matchId: string): Promise<void> {
    const stats = await this.playerMatchStatsRepository.findOne({
      where: { playerId, matchId },
    });

    if (stats) {
      stats.speedKillerAward = true;
      await this.playerMatchStatsRepository.save(stats);
    }
  }

  async applyFriendlyFirePenalty(playerId: string, matchId: string): Promise<void> {
    let stats = await this.playerMatchStatsRepository.findOne({
      where: { playerId, matchId },
    });

    if (!stats) {
      stats = this.playerMatchStatsRepository.create({
        playerId,
        matchId,
        frags: 0,
        deaths: 0,
        score: 0,
        currentKillStreak: 0,
        longestKillStreak: 0,
        friendlyFireCount: 0,
        friendlyFirePenalty: 0,
      });
    }

    stats.friendlyFireCount += 1;
    stats.friendlyFirePenalty += GAME_CONSTANTS.FRIENDLY_FIRE_PENALTY;
    if (GAME_CONSTANTS.FRIENDLY_FIRE_RESET_STREAK) {
      stats.currentKillStreak = 0;
    }
    stats.score = stats.frags - stats.deaths - stats.friendlyFirePenalty;

    await this.playerMatchStatsRepository.save(stats);
  }

  async getPlayerCountInMatch(matchId: string): Promise<number> {
    return this.playerMatchStatsRepository.count({
      where: { matchId },
    });
  }

  private async validatePlayerLimit(matchId: string): Promise<void> {
    const currentPlayerCount = await this.getPlayerCountInMatch(matchId);

    if (currentPlayerCount >= GAME_CONSTANTS.MAX_PLAYERS_PER_MATCH) {
      const errorMessage = `Match ${matchId} has reached the maximum limit of ${GAME_CONSTANTS.MAX_PLAYERS_PER_MATCH} players`;
      this.logger.warn(errorMessage);
      throw new BadRequestException(errorMessage);
    }
  }

  private async trackWeaponUsage(
    playerId: string,
    matchId: string,
    weaponName: string,
  ): Promise<void> {
    let weaponUsage = await this.weaponUsageRepository.findOne({
      where: { playerId, matchId, weaponName },
    });

    if (!weaponUsage) {
      weaponUsage = this.weaponUsageRepository.create({
        playerId,
        matchId,
        weaponName,
        killCount: 0,
      });
    }

    weaponUsage.killCount += 1;
    await this.weaponUsageRepository.save(weaponUsage);
  }

  private async calculateFavoriteWeapon(playerId: string, matchId: string): Promise<string | null> {
    const weaponUsages = await this.weaponUsageRepository.find({
      where: { playerId, matchId },
      order: { killCount: 'DESC' },
    });

    if (weaponUsages.length === 0) {
      return null;
    }

    return weaponUsages[0].weaponName;
  }
}
