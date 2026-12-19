import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { AuthModalScreen } from '../screens/AuthModalScreen';
import { DiscoveryScreen } from '../screens/DiscoveryScreen';
import { RestaurantDetailScreen } from '../screens/RestaurantDetailScreen';
import { colors, layout, radii, spacing, typography } from '../theme/tokens';

export type RootStackParamList = {
  Discovery: undefined;
  RestaurantDetail: { restaurantId: number };
  AuthModal: { reason?: 'session_expired' | 'review_required' } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function DiscoveryRoute({ navigation }: NativeStackScreenProps<RootStackParamList, 'Discovery'>) {
  const { isAuthenticated, user, logout } = useAuth();

  const authSlot = isAuthenticated && user ? (
    <View style={styles.authRow}>
      <View style={styles.avatar}>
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
      onPressRestaurant={(restaurant) =>
        navigation.navigate('RestaurantDetail', { restaurantId: restaurant.id })
      }
    />
  );
}

function RestaurantDetailRoute({
  route,
}: NativeStackScreenProps<RootStackParamList, 'RestaurantDetail'>) {
  return <RestaurantDetailScreen restaurantId={route.params.restaurantId} />;
}

export function RootNavigator() {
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
        <Stack.Screen
          name="Discovery"
          component={DiscoveryRoute}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="RestaurantDetail"
          component={RestaurantDetailRoute}
          options={{ title: 'Restaurant Details' }}
        />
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
