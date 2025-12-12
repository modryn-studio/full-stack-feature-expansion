import { useMutation } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import type { LoginCredentials, RegisterCredentials } from '../types/auth';

/**
 * Hook for login mutation
 */
export function useLogin() {
  const { login } = useAuth();

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => login(credentials),
  });
}

/**
 * Hook for register mutation
 */
export function useRegister() {
  const { register } = useAuth();

  return useMutation({
    mutationFn: (credentials: RegisterCredentials) => register(credentials),
  });
}

/**
 * Hook for logout mutation
 */
export function useLogout() {
  const { logout } = useAuth();

  return useMutation({
    mutationFn: () => logout(),
  });
}
