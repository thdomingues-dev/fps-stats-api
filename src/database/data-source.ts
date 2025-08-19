import { DataSource } from 'typeorm';
import { config } from 'dotenv';

config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_DATABASE || 'fps_stats',

  entities: ['src/features/**/*.entity.ts'],

  migrations: ['src/database/migrations/*.ts'],
  migrationsTableName: 'migrations',

  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',

  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});
