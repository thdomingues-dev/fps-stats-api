import { z } from 'zod';
import { uuidSchema, paginationSchema } from '../../../shared/schemas/common.schema';

export const getMatchRankingSchema = z.object({
  matchId: uuidSchema,
});

export const getGlobalRankingSchema = paginationSchema.extend({
  sortBy: z
    .enum([
      'totalScore',
      'totalFrags',
      'kdRatio',
      'winRate',
      'avgFragsPerMatch',
      'bestKillStreak',
      'friendlyFireRate',
    ])
    .default('totalScore'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  minMatches: z.number().int().nonnegative().default(0),
});

export const rankingFiltersSchema = z
  .object({
    dateFrom: z.date().optional(),
    dateTo: z.date().optional(),
    weapon: z.string().max(50).optional(),
    minFrags: z.number().int().nonnegative().optional(),
    maxDeaths: z.number().int().nonnegative().optional(),
    hasAwards: z.boolean().optional(),
  })
  .refine(
    data => {
      if (data.dateFrom && data.dateTo && data.dateFrom >= data.dateTo) {
        return false;
      }
      return true;
    },
    {
      message: 'Start date must be before end date',
      path: ['dateTo'],
    },
  );

export const comparePlayersSchema = z.object({
  playerIds: z
    .array(uuidSchema)
    .min(2, 'At least 2 players are required')
    .max(5, 'Maximum 5 players'),
  metrics: z
    .array(
      z.enum([
        'totalFrags',
        'totalDeaths',
        'kdRatio',
        'totalScore',
        'avgFragsPerMatch',
        'winRate',
        'bestKillStreak',
        'friendlyFireRate',
      ]),
    )
    .min(1, 'At least 1 metric must be selected'),
});

export const matchRankingResponseSchema = z.object({
  matchId: uuidSchema,
  gameMatchId: z.string(),
  startTime: z.date(),
  endTime: z.date().nullable(),
  duration: z.number().nullable(),
  ranking: z.array(
    z.object({
      position: z.number(),
      playerName: z.string(),
      frags: z.number(),
      deaths: z.number(),
      score: z.number(),
      favoriteWeapon: z.string().nullable(),
      longestKillStreak: z.number(),
      currentKillStreak: z.number(),
      noDeathAward: z.boolean(),
      speedKillerAward: z.boolean(),
      friendlyFireCount: z.number(),
      friendlyFirePenalty: z.number(),
    }),
  ),
});

export const globalRankingResponseSchema = z.object({
  totalPlayers: z.number(),
  ranking: z.array(
    z.object({
      position: z.number(),
      playerName: z.string(),
      totalFrags: z.number(),
      totalDeaths: z.number(),
      totalScore: z.number(),
      kdRatio: z.number(),
      matchesPlayed: z.number(),
      wins: z.number(),
      winRate: z.number(),
      avgFragsPerMatch: z.number(),
      avgDeathsPerMatch: z.number(),
      bestKillStreak: z.number(),
      mostUsedWeapon: z.string().nullable(),
      noDeathAwards: z.number(),
      speedKillerAwards: z.number(),
      totalFriendlyFire: z.number(),
      totalFriendlyFirePenalty: z.number(),
      friendlyFireRate: z.number(),
    }),
  ),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    pages: z.number(),
  }),
});

export const playerComparisonResponseSchema = z.object({
  players: z.array(
    z.object({
      playerId: uuidSchema,
      playerName: z.string(),
      metrics: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])),
    }),
  ),
  comparison: z.object({
    bestPerformer: z.record(z.string(), z.string()),
    averages: z.record(z.string(), z.number()),
    totals: z.record(z.string(), z.number()),
  }),
});

export type GetMatchRankingDto = z.infer<typeof getMatchRankingSchema>;
export type GetGlobalRankingDto = z.infer<typeof getGlobalRankingSchema>;
export type RankingFiltersDto = z.infer<typeof rankingFiltersSchema>;
export type ComparePlayersDto = z.infer<typeof comparePlayersSchema>;
export type MatchRankingResponse = z.infer<typeof matchRankingResponseSchema>;
export type GlobalRankingResponse = z.infer<typeof globalRankingResponseSchema>;
export type PlayerComparisonResponse = z.infer<typeof playerComparisonResponseSchema>;
