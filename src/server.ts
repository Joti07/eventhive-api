import app from './app';
import { pool } from './config/db';
import { env } from './config/env';

const server = app.listen(env.PORT, () => {
  console.log(`EventHive API listening on port ${env.PORT}`);
});

const shutdown = (signal: string) => {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
