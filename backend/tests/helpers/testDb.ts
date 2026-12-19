import { openDatabase, type SqliteDatabase } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrate';
import { seedDatabase } from '../../src/db/seed';

export const TEST_DEMO_USER_EMAIL = 'demo@localbuka.test';
export const TEST_DEMO_USER_PASSWORD = 'LocalTestPassword123!';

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

export function createSeededTestDb(): TestDbHandle {
  const handle = createTestDb();
  seedDatabase(handle.db, {
    demoUserEmail: TEST_DEMO_USER_EMAIL,
    demoUserPassword: TEST_DEMO_USER_PASSWORD,
    bcryptCost: 4, // fast test-only cost; production/CLI uses default cost 10
  });
  return handle;
}
