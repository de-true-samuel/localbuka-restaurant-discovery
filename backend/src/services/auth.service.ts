import bcrypt from 'bcryptjs';
import jwt, { TokenExpiredError, type SignOptions } from 'jsonwebtoken';
import type { UsersRepository } from '../repositories/users.repo';
import type { AuthResponse, UserDto } from '../types/api';
import { AppError } from '../utils/errors';
import type { LoginInput, SignupInput } from '../validators/auth.schema';

const DEFAULT_BCRYPT_COST = 10;

export interface AuthServiceConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptCost?: number;
}

export class AuthService {
  private readonly bcryptCost: number;

  constructor(
    private readonly usersRepo: UsersRepository,
    private readonly config: AuthServiceConfig,
  ) {
    this.bcryptCost = config.bcryptCost ?? DEFAULT_BCRYPT_COST;
  }

  private signToken(userId: number): string {
    const signOptions: SignOptions = {
      algorithm: 'HS256',
      expiresIn: this.config.jwtExpiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign({ sub: String(userId) }, this.config.jwtSecret, signOptions);
  }

  async signup(input: SignupInput): Promise<AuthResponse> {
    const existing = this.usersRepo.findAuthByEmail(input.email);
    if (existing) {
      throw AppError.emailAlreadyExists();
    }

    const passwordHash = await bcrypt.hash(input.password, this.bcryptCost);
    const user = this.usersRepo.createUser({
      displayName: input.displayName,
      email: input.email,
      passwordHash,
    });

    const token = this.signToken(user.id);
    return { token, user };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const record = this.usersRepo.findAuthByEmail(input.email);
    if (!record) {
      throw AppError.invalidCredentials();
    }

    const valid = await bcrypt.compare(input.password, record.passwordHash);
    if (!valid) {
      throw AppError.invalidCredentials();
    }

    const user: UserDto = {
      id: record.id,
      displayName: record.displayName,
      email: record.email,
      createdAt: record.createdAt,
    };

    const token = this.signToken(user.id);
    return { token, user };
  }

  me(userId: number): UserDto {
    const user = this.usersRepo.findPublicById(userId);
    if (!user) {
      throw AppError.unauthorized();
    }
    return user;
  }

  verifyToken(token: string): { userId: number } {
    try {
      const payload = jwt.verify(token, this.config.jwtSecret, {
        algorithms: ['HS256'],
      });

      if (typeof payload === 'string' || typeof payload.sub !== 'string') {
        throw AppError.unauthorized();
      }

      if (!/^[1-9]\d*$/.test(payload.sub)) {
        throw AppError.unauthorized();
      }

      const userId = Number(payload.sub);
      if (!Number.isSafeInteger(userId) || userId <= 0) {
        throw AppError.unauthorized();
      }

      return { userId };
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }
      if (err instanceof TokenExpiredError) {
        throw AppError.tokenExpired();
      }
      throw AppError.unauthorized();
    }
  }
}
