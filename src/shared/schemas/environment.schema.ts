import { z } from 'zod';

export const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3000').transform(Number),

  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.string().default('5432').transform(Number),
  DB_USERNAME: z.string().default('postgres'),
  DB_PASSWORD: z.string().default('password'),
  DB_DATABASE: z.string().default('fps_stats'),
  DB_SYNCHRONIZE: z
    .string()
    .default('true')
    .transform(val => val === 'true'),

  DB_LOGGING: z
    .string()
    .optional()
    .transform(val => val === 'true'),

  DB_MAX_CONNECTIONS: z
    .string()
    .optional()
    .transform(val => (val ? parseInt(val) : undefined)),
  DB_MIN_CONNECTIONS: z
    .string()
    .optional()
    .transform(val => (val ? parseInt(val) : undefined)),
});

export type EnvironmentVariables = z.infer<typeof environmentSchema>;
