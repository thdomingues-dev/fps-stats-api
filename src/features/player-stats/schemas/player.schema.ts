import { z } from 'zod';
import { uuidSchema, paginationSchema } from '../../../shared/schemas/common.schema';

export const getPlayerSchema = z.object({
  playerId: uuidSchema,
});

export const getPlayerByNameSchema = z.object({
  playerName: z.string().min(1, 'Player name is required').max(50, 'Player name too long').trim(),
});

export const listPlayersSchema = paginationSchema.extend({
  search: z
    .string()
    .max(50, 'Termo de busca muito longo')
    .optional()
    .transform(val => val?.trim()),
  sortBy: z.enum(['name', 'createdAt', 'totalFrags', 'totalDeaths']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

export const getPlayerMatchStatsSchema = z.object({
  playerId: uuidSchema,
  matchId: uuidSchema,
});

export const updatePlayerStatsSchema = z
  .object({
    frags: z.number().int().nonnegative().optional(),
    deaths: z.number().int().nonnegative().optional(),
    currentKillStreak: z.number().int().nonnegative().optional(),
    longestKillStreak: z.number().int().nonnegative().optional(),
    favoriteWeapon: z.string().max(50).optional(),
    noDeathAward: z.boolean().optional(),
    speedKillerAward: z.boolean().optional(),
    friendlyFireCount: z.number().int().nonnegative().optional(),
    friendlyFirePenalty: z.number().int().nonnegative().optional(),
  })
  .refine(
    data => {
      if (
        data.currentKillStreak !== undefined &&
        data.longestKillStreak !== undefined &&
        data.currentKillStreak > data.longestKillStreak
      ) {
        return false;
      }
      return true;
    },
    {
      message: 'Current kill streak cannot be greater than longest kill streak',
      path: ['currentKillStreak'],
    },
  );

export const playerResponseSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
  matchStats: z
    .array(
      z.object({
        matchId: uuidSchema,
        gameMatchId: z.string(),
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
    )
    .optional(),
});

export const playerMatchStatsResponseSchema = z.object({
  playerId: uuidSchema,
  playerName: z.string(),
  matchId: uuidSchema,
  gameMatchId: z.string(),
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
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type GetPlayerDto = z.infer<typeof getPlayerSchema>;
export type GetPlayerByNameDto = z.infer<typeof getPlayerByNameSchema>;
export type ListPlayersDto = z.infer<typeof listPlayersSchema>;
export type GetPlayerMatchStatsDto = z.infer<typeof getPlayerMatchStatsSchema>;
export type UpdatePlayerStatsDto = z.infer<typeof updatePlayerStatsSchema>;
export type PlayerResponse = z.infer<typeof playerResponseSchema>;
export type PlayerMatchStatsResponse = z.infer<typeof playerMatchStatsResponseSchema>;
