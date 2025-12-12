// User type (matches backend)
export interface User {
  id: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

// Auth credentials
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  password: string;
}

// Auth API response
export interface AuthResponse {
  accessToken: string;
  user: User;
}

// Auth context state
export interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Auth context value
export interface AuthContextValue extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<boolean>;
}
