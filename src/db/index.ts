import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
  var _postgresSchemaPromise: Promise<void> | undefined;
}

export function getPostgresUrl(): string | null {
  const candidates = [
    process.env['DATABASE_URL'],
    process.env['POSTGRES_URL'],
    process.env['NEON_DATABASE_URL'],
    process.env['POSTGRES_URL_NON_POOLING'],
  ];
  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (trimmed && /^postgres(ql)?:\/\//i.test(trimmed)) {
      return trimmed;
    }
  }
  return null;
}

export function isPostgresConfigured(): boolean {
  return getPostgresUrl() !== null;
}

function shouldUseSsl(connectionString: string): boolean {
  if (/sslmode=disable/i.test(connectionString)) return false;
  try {
    const parsed = new URL(connectionString);
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

export const getPool = (): Pool => {
  const connectionString = getPostgresUrl();
  if (!connectionString) {
    throw new Error('DATABASE_URL is not configured.');
  }
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      connectionString,
      ssl: shouldUseSsl(connectionString) ? true : false,
      max: 5,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL pool client:', err);
    });
  }
  return global._postgresPool;
};

export const getPostgresDb = () => drizzle(getPool(), { schema });

export async function ensurePostgresSchema(): Promise<void> {
  if (!isPostgresConfigured()) return;
  if (!global._postgresSchemaPromise) {
    global._postgresSchemaPromise = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          uid TEXT UNIQUE,
          name TEXT NOT NULL,
          email TEXT UNIQUE,
          phone TEXT UNIQUE,
          password_hash TEXT NOT NULL DEFAULT '',
          role TEXT NOT NULL DEFAULT 'student',
          student_type TEXT NOT NULL DEFAULT 'online',
          student_id_code TEXT UNIQUE,
          reset_requested_at TIMESTAMP,
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );
      `);
    })().catch((err) => {
      global._postgresSchemaPromise = undefined;
      throw err;
    });
  }
  await global._postgresSchemaPromise;
}
