import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { closeDb, getDb, type SqliteDatabase } from './connection';
import { logger } from '../utils/logger';

export function runMigrations(db: SqliteDatabase): void {
  const schemaPath = path.resolve(__dirname, 'schema.sql');
  const ddl = fs.readFileSync(schemaPath, 'utf-8');
  db.exec(ddl);
}

if (require.main === module) {
  const databaseUrl = process.env.DATABASE_URL?.trim() || './data/localbuka.sqlite';
  try {
    const db = getDb(databaseUrl);
    runMigrations(db);
    logger.info('Database migration completed', { databaseUrl });
  } finally {
    closeDb();
  }
}
