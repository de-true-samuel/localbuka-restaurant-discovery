import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ReviewForm } from '../src/components/ReviewForm';
import { AppApiError } from '../src/services/apiClient';

describe('FR-14: ReviewForm validation & 401 draft preservation', () => {
  it('shows inline validation errors without calling onSubmit for missing rating or whitespace comment', async () => {
    const onSubmit = jest.fn();
    const onRequestAuth = jest.fn();
    const onUnauthorized = jest.fn();

    await render(
      <ReviewForm
        isAuthenticated
        onSubmit={onSubmit}
        onRequestAuth={onRequestAuth}
        onUnauthorized={onUnauthorized}
      />,
    );

    // Missing rating
    await fireEvent.changeText(screen.getByLabelText('Review comment'), 'Great jollof rice!');
    await fireEvent.press(screen.getByLabelText('Submit Review'));
    expect(screen.getByText('Please select a star rating from 1 to 5.')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();

    // Rating selected, whitespace-only comment
    await fireEvent.press(screen.getByLabelText('Rate 5 stars'));
    await fireEvent.changeText(screen.getByLabelText('Review comment'), '    ');
    await fireEvent.press(screen.getByLabelText('Submit Review'));
    expect(screen.getByText('Please write a short comment before submitting.')).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('triggers onUnauthorized and preserves draft rating and comment on 401 TOKEN_EXPIRED', async () => {
    const onSubmit = jest.fn().mockRejectedValueOnce(
      new AppApiError({
        status: 401,
        code: 'TOKEN_EXPIRED',
        message: 'Your session has expired. Please log in again.',
      }),
    );
    const onUnauthorized = jest.fn();

    await render(
      <ReviewForm
        isAuthenticated
        onSubmit={onSubmit}
        onRequestAuth={jest.fn()}
        onUnauthorized={onUnauthorized}
      />,
    );

    await fireEvent.press(screen.getByLabelText('Rate 4 stars'));
    await fireEvent.changeText(
      screen.getByLabelText('Review comment'),
      'Piping hot smoky jollof delivered fast.',
    );
    await fireEvent.press(screen.getByLabelText('Submit Review'));

    await waitFor(() => {
      expect(onUnauthorized).toHaveBeenCalledTimes(1);
    });

    // Draft comment remains intact after expired-token error
    const commentInput = screen.getByLabelText('Review comment');
    expect(commentInput.props.value).toBe('Piping hot smoky jollof delivered fast.');
    expect(screen.getByText('Your session has expired. Please log in again.')).toBeTruthy();
  });

  it('preserves draft when unauthenticated user taps Sign in to review', async () => {
    const onRequestAuth = jest.fn();

    await render(
      <ReviewForm
        isAuthenticated={false}
        onSubmit={jest.fn()}
        onRequestAuth={onRequestAuth}
        onUnauthorized={jest.fn()}
      />,
    );

    await fireEvent.press(screen.getByLabelText('Rate 5 stars'));
    await fireEvent.changeText(screen.getByLabelText('Review comment'), 'Will post after login');
    await fireEvent.press(screen.getByLabelText('Sign in to review'));

    expect(onRequestAuth).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Review comment').props.value).toBe('Will post after login');
  });

  it('clears form and shows confirmation after successful submission', async () => {
    const onSubmit = jest.fn().mockResolvedValueOnce(undefined);

    await render(
      <ReviewForm
        isAuthenticated
        onSubmit={onSubmit}
        onRequestAuth={jest.fn()}
        onUnauthorized={jest.fn()}
      />,
    );

    await fireEvent.press(screen.getByLabelText('Rate 5 stars'));
    await fireEvent.changeText(screen.getByLabelText('Review comment'), 'Amazing food!');
    await fireEvent.press(screen.getByLabelText('Submit Review'));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ rating: 5, comment: 'Amazing food!' });
      expect(screen.getByText('Review posted! Thank you for sharing.')).toBeTruthy();
    });
    expect(screen.getByLabelText('Review comment').props.value).toBe('');
  });

  it('FR-B2: exposes accessible star picker labels, hints, checked states, and polite alerts', async () => {
    await render(
      <ReviewForm
        isAuthenticated
        onSubmit={jest.fn()}
        onRequestAuth={jest.fn()}
        onUnauthorized={jest.fn()}
      />,
    );

    expect(screen.getByRole('header', { name: 'Write a Review' })).toBeTruthy();
    expect(screen.getByLabelText('Star rating').props.accessibilityRole).toBe('radiogroup');

    const fourStars = screen.getByLabelText('Rate 4 stars');
    expect(fourStars.props.accessibilityHint).toBe('Sets your rating to 4 out of 5 stars');
    expect(fourStars.props.accessibilityState?.checked).toBe(false);

    await fireEvent.press(fourStars);
    expect(screen.getByLabelText('Rate 4 stars').props.accessibilityState?.checked).toBe(true);
    expect(screen.getByLabelText('Rate 3 stars').props.accessibilityState?.selected).toBe(true);
    expect(screen.getByLabelText('Rate 3 stars').props.accessibilityState?.checked).toBe(false);

    await fireEvent.press(screen.getByLabelText('Submit Review'));
    const commentAlert = screen.getByText('Please write a short comment before submitting.');
    expect(commentAlert.props.accessibilityRole).toBe('alert');
    expect(commentAlert.props.accessibilityLiveRegion).toBe('polite');
  });
});
