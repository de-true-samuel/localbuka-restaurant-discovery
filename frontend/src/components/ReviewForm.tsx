import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { AppApiError } from '../services/apiClient';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';

const MAX_COMMENT_LENGTH = 1000;

export interface ReviewFormPayload {
  rating: number;
  comment: string;
}

interface ReviewFormProps {
  isAuthenticated: boolean;
  onSubmit: (payload: ReviewFormPayload) => Promise<void>;
  onRequestAuth: () => void;
  onUnauthorized: () => void | Promise<void>;
}

export function ReviewForm({
  isAuthenticated,
  onSubmit,
  onRequestAuth,
  onUnauthorized,
}: ReviewFormProps) {
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ratingError, setRatingError] = useState<string | null>(null);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      onRequestAuth();
      return;
    }

    setRatingError(null);
    setCommentError(null);
    setFormError(null);
    setSuccessMessage(null);

    const trimmedComment = comment.trim();
    let hasClientError = false;

    if (rating < 1 || rating > 5) {
      setRatingError('Please select a star rating from 1 to 5.');
      hasClientError = true;
    }

    if (trimmedComment.length === 0) {
      setCommentError('Please write a short comment before submitting.');
      hasClientError = true;
    } else if (trimmedComment.length > MAX_COMMENT_LENGTH) {
      setCommentError(`Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.`);
      hasClientError = true;
    }

    if (hasClientError) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({ rating, comment: trimmedComment });
      setRating(0);
      setComment('');
      setSuccessMessage('Review posted! Thank you for sharing.');
    } catch (err) {
      if (err instanceof AppApiError) {
        if (err.status === 401) {
          setFormError(
            err.code === 'TOKEN_EXPIRED'
              ? 'Your session has expired. Please log in again.'
              : 'Please log in to submit your review.',
          );
          await onUnauthorized();
          return;
        }
        if (err.code === 'VALIDATION_ERROR' && err.fieldErrors) {
          if (err.fieldErrors.rating?.[0]) {
            setRatingError(err.fieldErrors.rating[0]);
          }
          if (err.fieldErrors.comment?.[0]) {
            setCommentError(err.fieldErrors.comment[0]);
          }
          if (!err.fieldErrors.rating && !err.fieldErrors.comment) {
            setFormError(err.message);
          }
          return;
        }
        setFormError(err.message);
      } else {
        setFormError('Could not submit your review. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.heading} accessibilityRole="header">
        Write a Review
      </Text>

      <View style={styles.starRow} accessibilityRole="radiogroup" accessibilityLabel="Star rating">
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= rating;
          return (
            <Pressable
              key={star}
              accessibilityRole="radio"
              accessibilityState={{ selected: filled, checked: star === rating }}
              accessibilityLabel={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
              accessibilityHint={`Sets your rating to ${star} out of 5 stars`}
              onPress={() => {
                setRating(star);
                setRatingError(null);
                setSuccessMessage(null);
              }}
              style={styles.starButton}
            >
              <Text style={[styles.starGlyph, filled && styles.starGlyphFilled]}>
                {filled ? '★' : '☆'}
              </Text>
            </Pressable>
          );
        })}
        <Text style={styles.ratingHint}>
          {rating > 0 ? `${rating}/5` : 'Tap to rate'}
        </Text>
      </View>

      {ratingError ? (
        <Text style={styles.errorText} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {ratingError}
        </Text>
      ) : null}

      <TextInput
        value={comment}
        onChangeText={(text) => {
          setComment(text);
          if (commentError) setCommentError(null);
          if (successMessage) setSuccessMessage(null);
        }}
        placeholder="Share your experience..."
        placeholderTextColor={colors.textSubtle}
        accessibilityLabel="Review comment"
        multiline
        maxLength={MAX_COMMENT_LENGTH}
        textAlignVertical="top"
        style={styles.input}
      />

      <View style={styles.counterRow}>
        <View style={styles.flex}>
          {commentError ? (
            <Text style={styles.errorText} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {commentError}
            </Text>
          ) : null}
        </View>
        <Text style={styles.counterText}>
          {comment.length} / {MAX_COMMENT_LENGTH}
        </Text>
      </View>

      {formError ? (
        <Text style={styles.errorText} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {formError}
        </Text>
      ) : null}

      {successMessage ? (
        <View style={styles.successBox}>
          <Text style={styles.successText} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {successMessage}
          </Text>
        </View>
      ) : null}

      {isAuthenticated ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Submit Review"
          accessibilityHint="Posts your rating and review comment"
          accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
          disabled={isSubmitting}
          onPress={() => void handleSubmit()}
          style={({ pressed }) => [
            styles.submitButton,
            isSubmitting && styles.submitDisabled,
            pressed && !isSubmitting && styles.pressed,
          ]}
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.surface} />
          ) : (
            <Text style={styles.submitText}>Submit Review</Text>
          )}
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign in to review"
          onPress={onRequestAuth}
          style={({ pressed }) => [styles.authButton, pressed && styles.pressed]}
        >
          <Text style={styles.authButtonText}>Sign in to review</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  heading: {
    ...typography.heading,
    color: colors.text,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  starButton: {
    width: layout.minTapTarget,
    height: layout.minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starGlyph: {
    fontSize: 28,
    color: colors.starInactive,
  },
  starGlyphFilled: {
    color: colors.star,
  },
  ratingHint: {
    ...typography.caption,
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
  input: {
    minHeight: 96,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.background,
    padding: spacing.md,
    ...typography.body,
    color: colors.text,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
  counterText: {
    ...typography.caption,
    color: colors.textSubtle,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    fontWeight: '600',
  },
  successBox: {
    backgroundColor: colors.successSoft,
    borderRadius: radii.sm,
    padding: spacing.sm,
  },
  successText: {
    ...typography.caption,
    color: colors.success,
    fontWeight: '600',
  },
  submitButton: {
    minHeight: layout.minTapTarget,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  submitDisabled: {
    opacity: 0.65,
  },
  submitText: {
    ...typography.body,
    color: colors.surface,
    fontWeight: '700',
  },
  authButton: {
    minHeight: layout.minTapTarget,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
  },
  authButtonText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
