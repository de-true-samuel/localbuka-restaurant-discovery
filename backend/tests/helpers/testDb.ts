import { openDatabase, type SqliteDatabase } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrate';

export interface TestDbHandle {
  db: SqliteDatabase;
  close: () => void;
}

export function createTestDb(): TestDbHandle {
  const db = openDatabase(':memory:');
  runMigrations(db);
  return {
    db,
    close: () => db.close(),
  };
}
