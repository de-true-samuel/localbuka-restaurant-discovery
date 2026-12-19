import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { ReviewForm } from '../components/ReviewForm';
import { useAuth } from '../context/AuthContext';
import type { RestaurantSummaryPatch } from '../hooks/useRestaurantsDiscovery';
import { AuthModalScreen } from '../screens/AuthModalScreen';
import { DiscoveryScreen } from '../screens/DiscoveryScreen';
import { RestaurantDetailScreen } from '../screens/RestaurantDetailScreen';
import { createRestaurantReview } from '../services/restaurantsApi';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';

export type RootStackParamList = {
  Discovery: undefined;
  RestaurantDetail: { restaurantId: number; distanceKm?: number | null };
  AuthModal: { reason?: 'session_expired' | 'review_required' } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const [latestSummaryPatch, setLatestSummaryPatch] = useState<RestaurantSummaryPatch | null>(null);

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Discovery"
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="Discovery" options={{ headerShown: false }}>
          {(props: NativeStackScreenProps<RootStackParamList, 'Discovery'>) => (
            <DiscoveryRoute {...props} summaryPatch={latestSummaryPatch} />
          )}
        </Stack.Screen>

        <Stack.Screen name="RestaurantDetail" options={{ title: 'Restaurant Details' }}>
          {(props: NativeStackScreenProps<RootStackParamList, 'RestaurantDetail'>) => (
            <RestaurantDetailRoute {...props} onSummaryUpdated={setLatestSummaryPatch} />
          )}
        </Stack.Screen>

        <Stack.Screen
          name="AuthModal"
          component={AuthModalScreen}
          options={{
            presentation: 'modal',
            headerShown: false,
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function DiscoveryRoute({
  navigation,
  summaryPatch,
}: NativeStackScreenProps<RootStackParamList, 'Discovery'> & {
  summaryPatch: RestaurantSummaryPatch | null;
}) {
  const { isAuthenticated, user, logout } = useAuth();

  const authSlot = isAuthenticated && user ? (
    <View style={styles.authRow}>
      <View style={styles.avatar} accessible={false} importantForAccessibility="no-hide-descendants">
        <Text style={styles.avatarText}>
          {user.displayName.trim().charAt(0).toUpperCase() || 'U'}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Log out"
        onPress={() => void logout()}
        style={({ pressed }) => [styles.authPill, pressed && styles.pressed]}
      >
        <Text style={styles.authPillText}>Log Out</Text>
      </Pressable>
    </View>
  ) : (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Log in or sign up"
      onPress={() => navigation.navigate('AuthModal')}
      style={({ pressed }) => [styles.authPillPrimary, pressed && styles.pressed]}
    >
      <Text style={styles.authPillPrimaryText}>Log In</Text>
    </Pressable>
  );

  return (
    <DiscoveryScreen
      authSlot={authSlot}
      summaryPatch={summaryPatch}
      onPressRestaurant={(restaurant) =>
        navigation.navigate('RestaurantDetail', {
          restaurantId: restaurant.id,
          distanceKm: restaurant.distanceKm ?? null,
        })
      }
    />
  );
}

function RestaurantDetailRoute({
  navigation,
  route,
  onSummaryUpdated,
}: NativeStackScreenProps<RootStackParamList, 'RestaurantDetail'> & {
  onSummaryUpdated: (patch: RestaurantSummaryPatch) => void;
}) {
  const { isAuthenticated, handleUnauthorized } = useAuth();

  return (
    <RestaurantDetailScreen
      restaurantId={route.params.restaurantId}
      distanceKm={route.params.distanceKm ?? null}
      onSummaryUpdated={onSummaryUpdated}
      renderReviewForm={({ restaurant, onReviewCreated }) => (
        <ReviewForm
          isAuthenticated={isAuthenticated}
          onSubmit={async (payload) => {
            const response = await createRestaurantReview(restaurant.id, payload);
            onReviewCreated(response.review, response.restaurantSummary);
          }}
          onRequestAuth={() =>
            navigation.navigate('AuthModal', { reason: 'review_required' })
          }
          onUnauthorized={async () => {
            await handleUnauthorized();
            navigation.navigate('AuthModal', { reason: 'session_expired' });
          }}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({
  authRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  authPill: {
    minHeight: layout.minTapTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authPillText: {
    ...typography.caption,
    color: colors.text,
    fontWeight: '600',
  },
  authPillPrimary: {
    minHeight: layout.minTapTarget,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authPillPrimaryText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
});
