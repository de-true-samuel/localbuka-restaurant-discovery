import { act, renderHook } from '@testing-library/react-native';
import { useDebounce } from '../src/hooks/useDebounce';

describe('FR-11: useDebounce', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps value unchanged before 300ms and updates once after 300ms idle', async () => {
    const { result, rerender } = await renderHook(
      ({ value, delay }: { value: string; delay: number }) => useDebounce(value, delay),
      { initialProps: { value: '', delay: 300 } },
    );

    expect(result.current).toBe('');

    await rerender({ value: 'j', delay: 300 });
    await act(() => {
      jest.advanceTimersByTime(100);
    });
    expect(result.current).toBe('');

    await rerender({ value: 'jo', delay: 300 });
    await act(() => {
      jest.advanceTimersByTime(150);
    });
    expect(result.current).toBe('');

    await rerender({ value: 'jollof', delay: 300 });
    await act(() => {
      jest.advanceTimersByTime(299);
    });
    expect(result.current).toBe('');

    await act(() => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toBe('jollof');
  });
});
