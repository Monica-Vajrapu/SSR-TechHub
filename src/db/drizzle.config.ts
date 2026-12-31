import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionUrl =
  process.env['DATABASE_URL']?.trim() ||
  process.env['POSTGRES_URL']?.trim() ||
  process.env['NEON_DATABASE_URL']?.trim() ||
  process.env['POSTGRES_URL_NON_POOLING']?.trim();

if (!connectionUrl) {
  throw new Error('DATABASE_URL (or POSTGRES_URL) must be set in environment variables.');
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: {
    url: connectionUrl,
  },
  verbose: true,
});
