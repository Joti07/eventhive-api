import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { env } from './env';

export const pool = new Pool({ connectionString: env.DATABASE_URL });

pool.on('error', (err) => {
  console.error('Unexpected PostgreSQL pool error:', err);
});

/** Anything that can run a query: the pool itself or a client inside a transaction. */
export interface Queryable {
  query<R extends QueryResultRow = any>(text: string, values?: unknown[]): Promise<QueryResult<R>>;
}

/**
 * Runs `fn` inside a single database transaction (BEGIN / COMMIT / ROLLBACK).
 * All SQL itself still lives in the repositories; they receive the transactional client.
 */
export const withTransaction = async <T>(fn: (client: PoolClient) => Promise<T>): Promise<T> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      /* ignore rollback failure, original error is more useful */
    }
    throw error;
  } finally {
    client.release();
  }
};
