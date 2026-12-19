import 'dotenv/config';
import { z } from 'zod';

const DURATION_REGEX = /^\d+(ms|s|m|h|d)$/;

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z
      .string()
      .default('4000')
      .refine((val) => /^\d+$/.test(val), { message: 'PORT must be an integer between 1 and 65535' })
      .transform((val) => Number(val))
      .refine((val) => val >= 1 && val <= 65535, {
        message: 'PORT must be an integer between 1 and 65535',
      }),
    DATABASE_URL: z.string().trim().min(1, 'DATABASE_URL must be a non-empty path or :memory:').default('./data/localbuka.sqlite'),
    JWT_SECRET: z.string().default(''),
    JWT_EXPIRES_IN: z
      .string()
      .trim()
      .regex(DURATION_REGEX, 'JWT_EXPIRES_IN must be a valid duration such as 24h, 12h, or 30m')
      .default('24h'),
    CORS_ORIGIN: z
      .string()
      .default('http://localhost:8081,http://localhost:19006,http://localhost:3000')
      .transform((val) =>
        val
          .split(',')
          .map((origin) => origin.trim())
          .filter((origin) => origin.length > 0),
      ),
    DEMO_USER_EMAIL: z
      .string()
      .trim()
      .toLowerCase()
      .default('demo@localbuka.test')
      .pipe(z.email('DEMO_USER_EMAIL must be a valid email address')),
    DEMO_USER_PASSWORD: z.string().optional(),
    TRUST_PROXY: z
      .string()
      .trim()
      .default('false')
      .transform((val, ctx): boolean | number => {
        const lower = val.toLowerCase();
        if (lower === 'false' || lower === '0' || lower === '') {
          return false;
        }
        if (lower === 'true') {
          return true;
        }
        if (/^[1-9]\d*$/.test(val)) {
          return Number(val);
        }
        ctx.addIssue({
          code: 'custom',
          message: 'TRUST_PROXY must be "false", "true", or a positive integer hop count (e.g., 1)',
        });
        return z.NEVER;
      }),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV !== 'test' && data.JWT_SECRET.length < 32) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET is required and must be at least 32 characters in development/production',
      });
    }
    if (data.NODE_ENV === 'test' && data.JWT_SECRET.length === 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET must be set in test environment',
      });
    }
    if (data.NODE_ENV === 'production' && data.CORS_ORIGIN.includes('*')) {
      ctx.addIssue({
        code: 'custom',
        path: ['CORS_ORIGIN'],
        message: 'CORS_ORIGIN must not contain "*" in production',
      });
    }
  });

export type AppEnv = {
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigins: string[];
  demoUserEmail: string;
  demoUserPassword?: string;
  trustProxy: boolean | number;
};

export function loadEnv(raw: NodeJS.ProcessEnv = process.env): AppEnv {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  return {
    nodeEnv: result.data.NODE_ENV,
    port: result.data.PORT,
    databaseUrl: result.data.DATABASE_URL,
    jwtSecret: result.data.JWT_SECRET,
    jwtExpiresIn: result.data.JWT_EXPIRES_IN,
    corsOrigins: result.data.CORS_ORIGIN,
    demoUserEmail: result.data.DEMO_USER_EMAIL,
    demoUserPassword: result.data.DEMO_USER_PASSWORD,
    trustProxy: result.data.TRUST_PROXY,
  };
}

export function requireDemoUserPassword(appEnv: AppEnv): string {
  if (!appEnv.demoUserPassword || appEnv.demoUserPassword.length < 8) {
    throw new Error(
      'DEMO_USER_PASSWORD must be set in backend/.env (minimum 8 characters) before running seed.',
    );
  }
  return appEnv.demoUserPassword;
}

export const env: AppEnv = loadEnv(process.env);
