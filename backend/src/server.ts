import { createApp } from './app';
import { env } from './config/env';
import { closeDb, getDb } from './db/connection';
import { runMigrations } from './db/migrate';
import { logger } from './utils/logger';

function startServer(): void {
  const db = getDb(env.databaseUrl);
  runMigrations(db);

  const app = createApp({
    db,
    corsOrigins: env.corsOrigins,
    trustProxy: env.trustProxy,
    authConfig: {
      jwtSecret: env.jwtSecret,
      jwtExpiresIn: env.jwtExpiresIn,
    },
  });

  const server = app.listen(env.port, '0.0.0.0', () => {
    logger.info('Server started', {
      port: env.port,
      nodeEnv: env.nodeEnv,
      databaseUrl: env.databaseUrl,
    });
  });

  const shutdown = (signal: string): void => {
    logger.info('Shutting down server', { signal });
    server.close(() => {
      closeDb();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
