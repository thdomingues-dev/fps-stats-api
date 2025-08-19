import { z } from 'zod';
import { GAME_CONSTANTS, LOG_PATTERNS } from '../constants';

export const uuidSchema = z.string().uuid({ message: 'ID must be a valid UUID' });

export const dateSchema = z.string().datetime({ message: 'Date must be in ISO 8601 format' });

export const filenameSchema = z
  .string()
  .min(1, { message: 'File name is required' })
  .max(255, { message: 'File name too long' })
  .regex(/^[^<>:"/\\|?*]+$/, { message: 'File name contains invalid characters' });

export const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-F]{6}$/i, { message: 'Color must be in hexadecimal format (#RRGGBB)' });

export const paginationSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(10),
});

export const fileUploadSchema = z.object({
  size: z
    .number()
    .max(GAME_CONSTANTS.MAX_LOG_FILE_SIZE_BYTES, { message: 'File too large (maximum 10MB)' }),
  mimetype: z.enum(GAME_CONSTANTS.ALLOWED_LOG_MIME_TYPES),
  originalname: filenameSchema,
  buffer: z.instanceof(Buffer),
});

export const logTimestampSchema = z.string().refine(
  val => {
    return LOG_PATTERNS.TIMESTAMP_VALIDATION.test(val);
  },
  {
    message: 'Timestamp must be in DD/MM/YYYY HH:mm:ss format',
  },
);

export type Pagination = z.infer<typeof paginationSchema>;
export type FileUpload = z.infer<typeof fileUploadSchema>;
