import { z } from 'zod';
import { fileUploadSchema, logTimestampSchema } from '../../../shared/schemas/common.schema';
import { GAME_CONSTANTS } from '../../../shared/constants';

export const logUploadSchema = z.object({
  file: fileUploadSchema,
  description: z
    .string()
    .max(500, 'Description too long')
    .optional()
    .transform(val => val?.trim()),
});

export const logProcessTextSchema = z.object({
  content: z
    .string()
    .min(1, 'Log content is required')
    .max(GAME_CONSTANTS.MAX_LOG_FILE_SIZE_BYTES, 'Log content too large (maximum 10MB)'),
  description: z
    .string()
    .max(500, 'Description too long')
    .optional()
    .transform(val => val?.trim()),
});

export const logEventSchema = z.object({
  timestamp: z.date(),
  type: z.enum(['match_start', 'match_end', 'kill', 'death']),
  data: z.record(z.string(), z.any()),
});

export const logLineSchema = z.object({
  raw: z.string().min(1, 'Log line cannot be empty'),
  timestamp: logTimestampSchema,
  content: z.string().min(1, 'Line content is required'),
});

export const logProcessingResultSchema = z.object({
  matchesProcessed: z.number().int().nonnegative(),
  eventsProcessed: z.number().int().nonnegative(),
  errors: z.array(z.string()).optional(),
  warnings: z.array(z.string()).optional(),
});

export const logProcessingConfigSchema = z.object({
  skipInvalidLines: z.boolean().default(true),
  validateEvents: z.boolean().default(true),
  maxErrors: z.number().int().positive().default(100),
});

export type LogUploadDto = z.infer<typeof logUploadSchema>;
export type LogProcessTextDto = z.infer<typeof logProcessTextSchema>;
export type LogEvent = z.infer<typeof logEventSchema>;
export type LogLine = z.infer<typeof logLineSchema>;
export type LogProcessingResult = z.infer<typeof logProcessingResultSchema>;
export type LogProcessingConfig = z.infer<typeof logProcessingConfigSchema>;
