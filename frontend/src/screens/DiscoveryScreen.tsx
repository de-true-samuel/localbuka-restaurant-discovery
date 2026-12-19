import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { API_BASE_URL } from '../config/env';
import { AppApiError, apiRequest } from '../services/apiClient';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';
import type { HealthResponse } from '../types/api';

type HealthState =
  | { status: 'loading' }
  | { status: 'connected'; data: HealthResponse }
  | { status: 'error'; message: string };

export function DiscoveryScreen() {
  const [health, setHealth] = useState<HealthState>({ status: 'loading' });

  const checkHealth = useCallback(async (signal?: AbortSignal) => {
    setHealth({ status: 'loading' });
    try {
      const data = await apiRequest<HealthResponse>('/health', { signal });
      setHealth({ status: 'connected', data });
    } catch (err) {
      if (signal?.aborted) {
        return;
      }
      const message =
        err instanceof AppApiError
          ? err.message
          : 'Unable to reach the LocalBuka backend API.';
      setHealth({ status: 'error', message });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>LocalBuka Discovery</Text>
        <Text style={styles.subtitle}>Backend connectivity check</Text>

        {health.status === 'loading' && (
          <View style={styles.stateRow}>
            <ActivityIndicator color={colors.primary} accessibilityLabel="Checking server status" />
            <Text style={styles.bodyText}>Connecting to {API_BASE_URL}...</Text>
          </View>
        )}

        {health.status === 'connected' && (
          <View style={[styles.badgeBox, styles.successBox]}>
            <Text style={styles.successTitle}>API Connected</Text>
            <Text style={styles.bodyText}>Database: {health.data.database}</Text>
            <Text style={styles.captionText}>{API_BASE_URL}</Text>
          </View>
        )}

        {health.status === 'error' && (
          <View style={[styles.badgeBox, styles.errorBox]}>
            <Text style={styles.errorTitle}>Connection Failed</Text>
            <Text style={styles.bodyText}>{health.message}</Text>
            <Text style={styles.captionText}>Target: {API_BASE_URL}</Text>
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry backend health check"
          onPress={() => void checkHealth()}
          style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
        >
          <Text style={styles.buttonText}>Check Again</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
  },
  stateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  badgeBox: {
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  successBox: {
    backgroundColor: colors.successSoft,
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
  },
  successTitle: {
    ...typography.heading,
    color: colors.success,
  },
  errorTitle: {
    ...typography.heading,
    color: colors.danger,
  },
  bodyText: {
    ...typography.body,
    color: colors.text,
  },
  captionText: {
    ...typography.caption,
    color: colors.textSubtle,
  },
  button: {
    minHeight: layout.minTapTarget,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonPressed: {
    backgroundColor: colors.primaryPressed,
  },
  buttonText: {
    ...typography.body,
    fontWeight: '600',
    color: colors.surface,
  },
});
