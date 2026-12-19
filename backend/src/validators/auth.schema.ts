import { z } from 'zod';
import { AppError, type FieldErrors } from '../utils/errors';

export const signupSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Display name must be at least 2 characters')
    .max(60, 'Display name must be 60 characters or fewer'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email('Must be a valid email address')),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be 72 characters or fewer'),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email('Must be a valid email address')),
  password: z
    .string()
    .min(1, 'Password is required')
    .max(72, 'Password must be 72 characters or fewer'),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

function toFieldErrors(err: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of err.issues) {
    const key = issue.path.length > 0 ? issue.path.join('.') : 'root';
    if (!fieldErrors[key]) {
      fieldErrors[key] = [];
    }
    fieldErrors[key].push(issue.message);
  }
  return fieldErrors;
}

export function parseSignupBody(rawBody: unknown): SignupInput {
  const result = signupSchema.safeParse(rawBody);
  if (!result.success) {
    throw AppError.validation('Invalid signup details', toFieldErrors(result.error));
  }
  return result.data;
}

export function parseLoginBody(rawBody: unknown): LoginInput {
  const result = loginSchema.safeParse(rawBody);
  if (!result.success) {
    throw AppError.validation('Invalid login details', toFieldErrors(result.error));
  }
  return result.data;
}
