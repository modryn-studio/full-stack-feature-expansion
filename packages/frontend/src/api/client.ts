import type { Issue, CreateIssueInput, UpdateIssueInput, IssueStatus, ApiError } from '../types/issue';
import type { AuthResponse, LoginCredentials, RegisterCredentials } from '../types/auth';

const API_BASE = '/api';

// Token storage in memory (not localStorage for security)
let accessToken: string | null = null;

// Callback for auth state changes (set by AuthContext)
let onAuthError: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function setOnAuthError(callback: (() => void) | null): void {
  onAuthError = callback;
}

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    requiresAuth: boolean = true
  ): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    // Add auth header if we have a token and request requires auth
    if (requiresAuth && accessToken) {
      headers['Authorization'] = `Bearer ${accessToken}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
      credentials: 'include', // Include cookies for refresh token
    });

    // Handle 401 - try to refresh token
    if (response.status === 401 && requiresAuth) {
      const refreshed = await this.tryRefreshToken();
      if (refreshed) {
        // Retry the original request with new token
        headers['Authorization'] = `Bearer ${accessToken}`;
        const retryResponse = await fetch(`${API_BASE}${endpoint}`, {
          ...options,
          headers,
          credentials: 'include',
        });

        if (!retryResponse.ok) {
          const error: ApiError = await retryResponse.json();
          throw new Error(error.error.message);
        }

        if (retryResponse.status === 204) {
          return undefined as T;
        }

        return retryResponse.json();
      } else {
        // Refresh failed - trigger auth error callback
        if (onAuthError) {
          onAuthError();
        }
        throw new Error('Session expired. Please login again.');
      }
    }

    if (!response.ok) {
      const error: ApiError = await response.json();
      throw new Error(error.error.message);
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return undefined as T;
    }

    return response.json();
  }

  private async tryRefreshToken(): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!response.ok) {
        return false;
      }

      const data: AuthResponse = await response.json();
      accessToken = data.accessToken;
      return true;
    } catch {
      return false;
    }
  }

  // ============================================================================
  // Auth endpoints (no auth required)
  // ============================================================================

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify(credentials),
      },
      false
    );
    accessToken = response.accessToken;
    return response;
  }

  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    const response = await this.request<AuthResponse>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify(credentials),
      },
      false
    );
    accessToken = response.accessToken;
    return response;
  }

  async refreshAuth(): Promise<AuthResponse | null> {
    try {
      const response = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!response.ok) {
        return null;
      }

      const data: AuthResponse = await response.json();
      accessToken = data.accessToken;
      return data;
    } catch {
      return null;
    }
  }

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
    } finally {
      accessToken = null;
    }
  }

  // ============================================================================
  // Issue endpoints (auth required)
  // ============================================================================

  async getIssues(status?: IssueStatus): Promise<Issue[]> {
    const query = status ? `?status=${status}` : '';
    return this.request<Issue[]>(`/issues${query}`);
  }

  async getIssue(id: string): Promise<Issue> {
    return this.request<Issue>(`/issues/${id}`);
  }

  async createIssue(data: CreateIssueInput): Promise<Issue> {
    return this.request<Issue>('/issues', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateIssue(id: string, data: UpdateIssueInput): Promise<Issue> {
    return this.request<Issue>(`/issues/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  async deleteIssue(id: string): Promise<void> {
    return this.request<void>(`/issues/${id}`, {
      method: 'DELETE',
    });
  }
}

export const apiClient = new ApiClient();
