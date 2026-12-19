import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppApiError, setApiTokenGetter } from '../services/apiClient';
import {
  fetchMeRequest,
  loginRequest,
  signupRequest,
  type LoginPayload,
  type SignupPayload,
} from '../services/authApi';
import { tokenStorage } from '../services/tokenStorage';
import type { User } from '../types/api';

interface AuthContextValue {
  user: User | null;
  isRestoring: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  signup: (payload: SignupPayload) => Promise<void>;
  logout: () => Promise<void>;
  handleUnauthorized: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const tokenRef = useRef<string | null>(null);

  useEffect(() => {
    setApiTokenGetter(() => tokenRef.current);
  }, []);

  const clearSession = useCallback(async () => {
    tokenRef.current = null;
    setUser(null);
    await tokenStorage.clearToken();
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const storedToken = await tokenStorage.getToken();
        if (!storedToken) {
          return;
        }
        tokenRef.current = storedToken;
        const { user: restoredUser } = await fetchMeRequest();
        if (active) {
          setUser(restoredUser);
        }
      } catch (err) {
        if (err instanceof AppApiError && err.status === 401) {
          await clearSession();
        } else {
          // On transient network error, clear in-memory session safely without crashing boot
          tokenRef.current = null;
          if (active) {
            setUser(null);
          }
        }
      } finally {
        if (active) {
          setIsRestoring(false);
        }
      }
    }

    void restoreSession();
    return () => {
      active = false;
    };
  }, [clearSession]);

  const login = useCallback(async (payload: LoginPayload) => {
    const response = await loginRequest(payload);
    tokenRef.current = response.token;
    await tokenStorage.setToken(response.token);
    setUser(response.user);
  }, []);

  const signup = useCallback(async (payload: SignupPayload) => {
    const response = await signupRequest(payload);
    tokenRef.current = response.token;
    await tokenStorage.setToken(response.token);
    setUser(response.user);
  }, []);

  const logout = useCallback(async () => {
    await clearSession();
  }, [clearSession]);

  const handleUnauthorized = useCallback(async () => {
    await clearSession();
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isRestoring,
      isAuthenticated: user !== null,
      login,
      signup,
      logout,
      handleUnauthorized,
    }),
    [user, isRestoring, login, signup, logout, handleUnauthorized],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
