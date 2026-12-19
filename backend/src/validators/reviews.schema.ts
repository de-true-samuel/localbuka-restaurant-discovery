import { z } from 'zod';
import { AppError, type FieldErrors } from '../utils/errors';

// Unknown keys (e.g., spoofed userId, author, createdAt) are stripped by Zod's default behavior.
export const createReviewSchema = z.object({
  rating: z
    .number({ error: 'Rating must be an integer between 1 and 5' })
    .int('Rating must be an integer between 1 and 5')
    .min(1, 'Rating must be between 1 and 5')
    .max(5, 'Rating must be between 1 and 5'),
  comment: z
    .string({ error: 'Comment is required' })
    .trim()
    .min(1, 'Comment cannot be empty')
    .max(1000, 'Comment must be 1000 characters or fewer'),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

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

export function parseCreateReviewBody(rawBody: unknown): CreateReviewInput {
  const result = createReviewSchema.safeParse(rawBody);
  if (!result.success) {
    throw AppError.validation('Invalid review submission', toFieldErrors(result.error));
  }
  return result.data;
}
