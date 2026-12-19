import type { SqliteDatabase } from '../db/connection';
import type { UserDto } from '../types/api';
import { AppError } from '../utils/errors';

interface UserPublicRow {
  id: number;
  display_name: string;
  email: string;
  created_at: string;
}

interface UserAuthRow extends UserPublicRow {
  password_hash: string;
}

export interface UserAuthRecord extends UserDto {
  passwordHash: string;
}

function mapPublicUser(row: UserPublicRow): UserDto {
  return {
    id: row.id,
    displayName: row.display_name,
    email: row.email,
    createdAt: row.created_at,
  };
}

function isUniqueConstraintError(err: unknown): boolean {
  if (err === null || typeof err !== 'object') {
    return false;
  }
  const code = (err as { code?: unknown }).code;
  return code === 'SQLITE_CONSTRAINT_UNIQUE' || code === 'SQLITE_CONSTRAINT';
}

export class UsersRepository {
  constructor(private readonly db: SqliteDatabase) {}

  findPublicById(id: number): UserDto | null {
    const row = this.db
      .prepare('SELECT id, display_name, email, created_at FROM users WHERE id = ?')
      .get(id) as UserPublicRow | undefined;

    return row ? mapPublicUser(row) : null;
  }

  findAuthByEmail(email: string): UserAuthRecord | null {
    const row = this.db
      .prepare('SELECT id, display_name, email, password_hash, created_at FROM users WHERE email = ?')
      .get(email) as UserAuthRow | undefined;

    if (!row) {
      return null;
    }

    return {
      ...mapPublicUser(row),
      passwordHash: row.password_hash,
    };
  }

  createUser(params: { displayName: string; email: string; passwordHash: string }): UserDto {
    try {
      const info = this.db
        .prepare('INSERT INTO users (display_name, email, password_hash) VALUES (?, ?, ?)')
        .run(params.displayName, params.email, params.passwordHash);

      const created = this.findPublicById(Number(info.lastInsertRowid));
      if (!created) {
        throw AppError.internal('Failed to load newly created user');
      }
      return created;
    } catch (err) {
      if (isUniqueConstraintError(err)) {
        throw AppError.emailAlreadyExists();
      }
      throw err;
    }
  }
}
