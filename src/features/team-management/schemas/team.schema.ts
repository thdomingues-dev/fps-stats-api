import { z } from 'zod';
import { uuidSchema, hexColorSchema } from '../../../shared/schemas/common.schema';
import { TEAM_COLOR_VALUES } from '../../../shared/constants';

export const createTeamSchema = z.object({
  name: z.string().min(1, 'Team name is required').max(50, 'Team name too long').trim(),
  color: z.enum(TEAM_COLOR_VALUES, {
    message: `Color must be one of the valid colors: ${TEAM_COLOR_VALUES.join(', ')}`,
  }),
  description: z
    .string()
    .max(200, 'Description too long')
    .optional()
    .transform(val => val?.trim()),
});

export const teamAssignmentSchema = z.object({
  playerName: z.string().min(1, 'Player name is required').max(50, 'Player name too long').trim(),
  teamId: uuidSchema,
});

export const updateTeamSchema = createTeamSchema.partial();

export const getTeamsByMatchSchema = z.object({
  matchId: uuidSchema,
});

export const deleteTeamSchema = z.object({
  teamId: uuidSchema,
});

export const teamResponseSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  color: hexColorSchema,
  description: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  playerAssignments: z
    .array(
      z.object({
        id: uuidSchema,
        playerId: uuidSchema,
        playerName: z.string(),
        matchId: uuidSchema,
      }),
    )
    .optional(),
});

export type CreateTeamDto = z.infer<typeof createTeamSchema>;
export type TeamAssignmentDto = z.infer<typeof teamAssignmentSchema>;
export type UpdateTeamDto = z.infer<typeof updateTeamSchema>;
export type GetTeamsByMatchDto = z.infer<typeof getTeamsByMatchSchema>;
export type DeleteTeamDto = z.infer<typeof deleteTeamSchema>;
export type TeamResponse = z.infer<typeof teamResponseSchema>;
