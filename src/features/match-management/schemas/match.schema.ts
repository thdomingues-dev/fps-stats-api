import { z } from 'zod';
import { uuidSchema } from '../../../shared/schemas/common.schema';

export const createMatchSchema = z.object({
  gameMatchId: z.string().min(1, 'Game match ID is required').max(100, 'Match ID too long').trim(),
  startTime: z.date(),
});

export const endMatchSchema = z.object({
  endTime: z.date(),
});

export const updateMatchSchema = z
  .object({
    gameMatchId: z.string().min(1).max(100).trim().optional(),
    startTime: z.date().optional(),
    endTime: z.date().optional(),
    status: z.enum(['active', 'finished']).optional(),
  })
  .refine(
    data => {
      if (data.endTime && data.status !== 'finished') {
        return false;
      }
      return true;
    },
    {
      message: 'Match must be marked as finished when endTime is provided',
      path: ['status'],
    },
  );

export const getMatchSchema = z.object({
  matchId: uuidSchema,
});

export const listMatchesSchema = z
  .object({
    status: z.enum(['active', 'finished']).optional(),
    startDate: z.date().optional(),
    endDate: z.date().optional(),
    gameMatchId: z.string().optional(),
  })
  .refine(
    data => {
      if (data.startDate && data.endDate && data.startDate >= data.endDate) {
        return false;
      }
      return true;
    },
    {
      message: 'Start date must be before end date',
      path: ['endDate'],
    },
  );

export const matchResponseSchema = z.object({
  id: uuidSchema,
  gameMatchId: z.string(),
  startTime: z.date(),
  endTime: z.date().nullable(),
  status: z.enum(['active', 'finished']),
  createdAt: z.date(),
  updatedAt: z.date(),
  playerStats: z
    .array(
      z.object({
        playerId: uuidSchema,
        playerName: z.string(),
        frags: z.number(),
        deaths: z.number(),
        score: z.number(),
      }),
    )
    .optional(),
});

export type CreateMatchDto = z.infer<typeof createMatchSchema>;
export type EndMatchDto = z.infer<typeof endMatchSchema>;
export type UpdateMatchDto = z.infer<typeof updateMatchSchema>;
export type GetMatchDto = z.infer<typeof getMatchSchema>;
export type ListMatchesDto = z.infer<typeof listMatchesSchema>;
export type MatchResponse = z.infer<typeof matchResponseSchema>;
