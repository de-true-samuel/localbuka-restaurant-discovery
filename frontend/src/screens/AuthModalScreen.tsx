import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { AppApiError } from '../services/apiClient';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'AuthModal'>;

export function AuthModalScreen({ navigation, route }: Props) {
  const { login, signup } = useAuth();
  const reason = route.params?.reason;

  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const bannerMessage =
    reason === 'session_expired'
      ? 'Your session has expired. Please log in again.'
      : reason === 'review_required'
        ? 'Sign in or create an account to submit your review. Your draft is preserved.'
        : null;

  const handleSubmit = async () => {
    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();

    if (mode === 'signup' && trimmedName.length < 2) {
      setErrorMessage('Display name must be at least 2 characters.');
      return;
    }
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }
    if (mode === 'login' && password.length === 0) {
      setErrorMessage('Password is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      if (mode === 'login') {
        await login({ email: trimmedEmail, password });
      } else {
        await signup({ displayName: trimmedName, email: trimmedEmail, password });
      }
      navigation.goBack();
    } catch (err) {
      if (err instanceof AppApiError) {
        if (err.fieldErrors) {
          const firstFieldMessage = Object.values(err.fieldErrors).flat()[0];
          setErrorMessage(firstFieldMessage || err.message);
        } else {
          setErrorMessage(err.message);
        }
      } else {
        setErrorMessage('Unable to complete authentication. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} accessibilityViewIsModal>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerRow}>
            <Text style={styles.title} accessibilityRole="header">
              {mode === 'login' ? 'Log In' : 'Create Account'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close authentication modal"
              onPress={() => navigation.goBack()}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          {bannerMessage ? (
            <View style={styles.banner}>
              <Text style={styles.bannerText} accessibilityRole="alert" accessibilityLiveRegion="polite">
                {bannerMessage}
              </Text>
            </View>
          ) : null}

          <View style={styles.modeToggle}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: mode === 'login' }}
              onPress={() => {
                setMode('login');
                setErrorMessage(null);
              }}
              style={[styles.toggleTab, mode === 'login' && styles.toggleTabActive]}
            >
              <Text style={[styles.toggleText, mode === 'login' && styles.toggleTextActive]}>
                Log In
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: mode === 'signup' }}
              onPress={() => {
                setMode('signup');
                setErrorMessage(null);
              }}
              style={[styles.toggleTab, mode === 'signup' && styles.toggleTabActive]}
            >
              <Text style={[styles.toggleText, mode === 'signup' && styles.toggleTextActive]}>
                Sign Up
              </Text>
            </Pressable>
          </View>

          {mode === 'signup' ? (
            <View style={styles.field}>
              <Text style={styles.label}>Display Name</Text>
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="e.g., Amina Bello"
                placeholderTextColor={colors.textSubtle}
                accessibilityLabel="Display Name"
                autoCapitalize="words"
                style={styles.input}
              />
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor={colors.textSubtle}
              accessibilityLabel="Email address"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={mode === 'signup' ? 'At least 8 characters' : 'Your password'}
              placeholderTextColor={colors.textSubtle}
              accessibilityLabel="Password"
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
            />
          </View>

          {errorMessage ? (
            <Text style={styles.errorText} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {errorMessage}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={mode === 'login' ? 'Submit login' : 'Submit sign up'}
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
              <Text style={styles.submitText}>
                {mode === 'login' ? 'Log In' : 'Create Account'}
              </Text>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  closeButton: {
    minHeight: layout.minTapTarget,
    minWidth: layout.minTapTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  closeText: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  banner: {
    backgroundColor: colors.warningSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.warning,
  },
  bannerText: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '600',
  },
  modeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: radii.md,
    padding: spacing.xs,
    gap: spacing.xs,
  },
  toggleTab: {
    flex: 1,
    minHeight: layout.minTapTarget,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleTabActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleText: {
    ...typography.body,
    color: colors.textMuted,
    fontWeight: '600',
  },
  toggleTextActive: {
    color: colors.primary,
  },
  field: {
    gap: spacing.xs,
  },
  label: {
    ...typography.caption,
    color: colors.text,
    fontWeight: '600',
  },
  input: {
    minHeight: layout.minTapTarget,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.background,
    ...typography.body,
    color: colors.text,
  },
  errorText: {
    ...typography.caption,
    color: colors.danger,
    fontWeight: '600',
  },
  submitButton: {
    minHeight: layout.minTapTarget + 4,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitDisabled: {
    opacity: 0.65,
  },
  submitText: {
    ...typography.body,
    color: colors.surface,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
