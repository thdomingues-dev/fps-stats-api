import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { environmentSchema } from './shared/schemas/environment.schema';
import { MatchModule } from './features/match-management/match.module';
import { PlayerStatsModule } from './features/player-stats/player-stats.module';
import { LogProcessingModule } from './features/log-processing/log-processing.module';
import { RankingModule } from './features/ranking/ranking.module';
import { TeamModule } from './features/team-management/team.module';

import { Match } from './features/match-management/match.entity';
import { Player } from './features/player-stats/entities/player.entity';
import { PlayerMatchStats } from './features/player-stats/entities/player-match-stats.entity';
import { Team } from './features/team-management/entities/team.entity';
import { PlayerTeamAssignment } from './features/team-management/entities/player-team-assignment.entity';
import { WeaponUsage } from './features/player-stats/entities/weapon-usage.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: config => {
        try {
          return environmentSchema.parse(config);
        } catch (error) {
          throw new Error(`Environment validation failed: ${error.message}`);
        }
      },
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST', 'localhost'),
        port: configService.get('DB_PORT', 5432),
        username: configService.get('DB_USERNAME', 'postgres'),
        password: configService.get('DB_PASSWORD', 'password'),
        database: configService.get('DB_DATABASE', 'fps_stats'),
        entities: [Match, Player, PlayerMatchStats, Team, PlayerTeamAssignment, WeaponUsage],

        migrations: ['dist/database/migrations/*.js'],
        migrationsRun: configService.get('NODE_ENV') === 'production',
        synchronize:
          configService.get('DB_SYNCHRONIZE', true) &&
          configService.get('NODE_ENV') !== 'production',

        logging: configService.get('NODE_ENV') === 'development',

        extra: {
          max:
            configService.get('DB_MAX_CONNECTIONS') ||
            (configService.get('NODE_ENV') === 'production' ? 20 : 10),
          min: configService.get('DB_MIN_CONNECTIONS') || 2,
          idle: 10000,
          connectionTimeoutMillis: 2000,
        },

        ssl: configService.get('NODE_ENV') === 'production' ? { rejectUnauthorized: false } : false,
      }),
      inject: [ConfigService],
    }),

    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const isProduction = configService.get('NODE_ENV') === 'production';

        return {
          throttlers: [
            {
              name: 'default',
              ttl: 60000,
              limit: isProduction ? 60 : 1000,
            },
            {
              name: 'strict',
              ttl: 60000,
              limit: isProduction ? 5 : 1000,
            },
          ],
          generateKey: (context, tracker) => tracker,
          skipIf: () => !isProduction,
        };
      },
      inject: [ConfigService],
    }),
    MatchModule,
    PlayerStatsModule,
    LogProcessingModule,
    RankingModule,
    TeamModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
