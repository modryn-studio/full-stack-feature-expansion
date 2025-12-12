import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiClient, setAccessToken, setOnAuthError } from '../api/client';
import type {
  User,
  LoginCredentials,
  RegisterCredentials,
  AuthContextValue,
} from '../types/auth';
import toast from 'react-hot-toast';

// ============================================================================
// Context
// ============================================================================

const AuthContext = createContext<AuthContextValue | null>(null);

// ============================================================================
// Provider
// ============================================================================

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  const isAuthenticated = !!user && !!accessToken;

  // Handle auth errors (token refresh failed)
  const handleAuthError = useCallback(() => {
    setUser(null);
    setToken(null);
    setAccessToken(null);
    toast.error('Session expired. Please login again.');
  }, []);

  // Set up auth error callback
  useEffect(() => {
    setOnAuthError(handleAuthError);
    return () => setOnAuthError(null);
  }, [handleAuthError]);

  // Try to restore session on mount
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await apiClient.refreshAuth();
        if (response) {
          setUser(response.user);
          setToken(response.accessToken);
        }
      } catch {
        // No valid session, that's okay
      } finally {
        setIsLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Set up token refresh timer
  useEffect(() => {
    if (!accessToken) return;

    // Refresh token 1 minute before expiry (14 minutes)
    const refreshInterval = 14 * 60 * 1000;

    const timer = setInterval(async () => {
      try {
        const response = await apiClient.refreshAuth();
        if (response) {
          setToken(response.accessToken);
        } else {
          handleAuthError();
        }
      } catch {
        handleAuthError();
      }
    }, refreshInterval);

    return () => clearInterval(timer);
  }, [accessToken, handleAuthError]);

  // ============================================================================
  // Auth Methods
  // ============================================================================

  const login = useCallback(async (credentials: LoginCredentials) => {
    // Clear any cached data from previous user
    queryClient.clear();
    
    const response = await apiClient.login(credentials);
    setUser(response.user);
    setToken(response.accessToken);
    toast.success('Welcome back!');
  }, [queryClient]);

  const register = useCallback(async (credentials: RegisterCredentials) => {
    // Clear any cached data from previous user
    queryClient.clear();
    
    const response = await apiClient.register(credentials);
    setUser(response.user);
    setToken(response.accessToken);
    toast.success('Account created successfully!');
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } finally {
      setUser(null);
      setToken(null);
      setAccessToken(null);
      // Clear all cached data
      queryClient.clear();
      toast.success('Logged out successfully');
    }
  }, [queryClient]);

  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      const response = await apiClient.refreshAuth();
      if (response) {
        setUser(response.user);
        setToken(response.accessToken);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  // ============================================================================
  // Context Value
  // ============================================================================

  const value: AuthContextValue = {
    user,
    accessToken,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    refreshToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ============================================================================
// Hook
// ============================================================================

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
