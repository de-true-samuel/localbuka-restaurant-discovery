import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

export type SqliteDatabase = Database.Database;

let singletonDb: SqliteDatabase | null = null;

export function openDatabase(databaseUrl: string): SqliteDatabase {
  const isMemory = databaseUrl === ':memory:';
  const resolvedPath = isMemory ? databaseUrl : path.resolve(process.cwd(), databaseUrl);

  if (!isMemory) {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new Database(resolvedPath);
  db.pragma('foreign_keys = ON');
  if (!isMemory) {
    db.pragma('journal_mode = WAL');
  }
  return db;
}

export function getDb(databaseUrl?: string): SqliteDatabase {
  if (!singletonDb) {
    const targetUrl = databaseUrl ?? process.env.DATABASE_URL ?? './data/localbuka.sqlite';
    singletonDb = openDatabase(targetUrl);
  }
  return singletonDb;
}

export function closeDb(): void {
  if (singletonDb) {
    singletonDb.close();
    singletonDb = null;
  }
}
