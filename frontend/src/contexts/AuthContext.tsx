import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  apiRequest,
  getApiBaseUrl,
  getStoredToken,
  setStoredToken,
} from '@/lib/apiClient';
import type { AdminPermissionKey, UserProfile } from '@/types/api';
import { formatAppError } from '@/utils/errors';

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  hasPermission: (permission: AdminPermissionKey) => boolean;
  authError: string | null;
  googleEnabled: boolean;
  passwordResetEnabled: boolean;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signInAsAdmin: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithEmail: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ error: string | null }>;
  signInWithGoogle: (redirectPath?: string) => void;
  completeOAuthToken: (token: string) => Promise<{ error: string | null }>;
  requestPasswordReset: (email: string) => Promise<{ error: string | null; message: string | null }>;
  resetPasswordWithToken: (token: string, newPassword: string) => Promise<{ error: string | null }>;
  updateProfileName: (fullName: string) => Promise<{ error: string | null }>;
  updatePassword: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ error: string | null }>;
  signOut: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [googleEnabled, setGoogleEnabled] = useState<boolean>(false);
  const [passwordResetEnabled, setPasswordResetEnabled] = useState<boolean>(false);

  const loadCurrentUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }

    try {
      const res = await apiRequest<{ user: UserProfile }>('/auth/me');
      setUser(res.user);
      setAuthError(null);
    } catch (err) {
      setStoredToken(null);
      setUser(null);
      setAuthError(formatAppError(err, 'Session expired. Please sign in again.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCurrentUser();
    void apiRequest<{ enabled: boolean; passwordResetEnabled?: boolean }>(
      '/auth/google/status',
      { auth: false }
    )
      .then((res) => {
        setGoogleEnabled(Boolean(res.enabled));
        setPasswordResetEnabled(Boolean(res.passwordResetEnabled));
      })
      .catch(() => {
        setGoogleEnabled(false);
        setPasswordResetEnabled(false);
      });
  }, [loadCurrentUser]);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      const res = await apiRequest<{ user: UserProfile; token: string }>(
        '/auth/login',
        {
          method: 'POST',
          auth: false,
          body: { email: email.trim().toLowerCase(), password },
        }
      );
      setStoredToken(res.token);
      setUser(res.user);
      return { error: null };
    } catch (err) {
      return { error: formatAppError(err, 'Sign in failed.') };
    }
  }, []);

  const signInAsAdmin = useCallback(async (email: string, password: string) => {
    setAuthError(null);
    try {
      const res = await apiRequest<{ user: UserProfile; token: string }>(
        '/auth/admin/login',
        {
          method: 'POST',
          auth: false,
          body: { email: email.trim().toLowerCase(), password },
        }
      );
      setStoredToken(res.token);
      setUser(res.user);
      return { error: null };
    } catch (err) {
      return { error: formatAppError(err, 'Administrator sign in failed.') };
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (fullName: string, email: string, password: string) => {
      setAuthError(null);
      try {
        // Role is never passed or accepted from client registration.
        const res = await apiRequest<{ user: UserProfile; token: string }>(
          '/auth/register',
          {
            method: 'POST',
            auth: false,
            body: {
              fullName: fullName.trim(),
              email: email.trim().toLowerCase(),
              password,
            },
          }
        );
        setStoredToken(res.token);
        setUser(res.user);
        return { error: null };
      } catch (err) {
        return { error: formatAppError(err, 'Registration failed.') };
      }
    },
    []
  );

  const signInWithGoogle = useCallback((redirectPath = '/my-reports') => {
    const baseUrl = getApiBaseUrl();
    if (!baseUrl) {
      setAuthError(
        'Frontend API URL (VITE_API_URL) is not configured. Google sign-in cannot start.'
      );
      return;
    }
    const safeNext = redirectPath.startsWith('/') ? redirectPath : '/my-reports';
    window.location.href = `${baseUrl}/auth/google?next=${encodeURIComponent(safeNext)}`;
  }, []);

  const completeOAuthToken = useCallback(async (token: string) => {
    setStoredToken(token);
    try {
      const res = await apiRequest<{ user: UserProfile }>('/auth/me');
      setUser(res.user);
      setAuthError(null);
      return { error: null };
    } catch (err) {
      setStoredToken(null);
      setUser(null);
      return { error: formatAppError(err, 'Unable to verify Google login session.') };
    }
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    try {
      const res = await apiRequest<{ message: string }>('/auth/forgot-password', {
        method: 'POST',
        auth: false,
        body: { email: email.trim().toLowerCase() },
      });
      return { error: null, message: res.message };
    } catch (err) {
      return {
        error: formatAppError(err, 'Unable to send password reset email.'),
        message: null,
      };
    }
  }, []);

  const resetPasswordWithToken = useCallback(
    async (token: string, newPassword: string) => {
      try {
        await apiRequest<{ message: string }>('/auth/reset-password', {
          method: 'POST',
          auth: false,
          body: { token, newPassword },
        });
        return { error: null };
      } catch (err) {
        return { error: formatAppError(err, 'Unable to reset password.') };
      }
    },
    []
  );

  const updateProfileName = useCallback(async (fullName: string) => {
    try {
      const res = await apiRequest<{ user: UserProfile }>('/auth/profile', {
        method: 'PATCH',
        body: { fullName: fullName.trim() },
      });
      setUser(res.user);
      return { error: null };
    } catch (err) {
      return { error: formatAppError(err, 'Unable to update profile.') };
    }
  }, []);

  const updatePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      try {
        await apiRequest<{ message: string }>('/auth/password', {
          method: 'PATCH',
          body: { currentPassword, newPassword },
        });
        return { error: null };
      } catch (err) {
        return { error: formatAppError(err, 'Unable to update password.') };
      }
    },
    []
  );

  const signOut = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setAuthError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadCurrentUser();
  }, [loadCurrentUser]);

  const isAdmin = Boolean(
    user && (user.role === 'admin' || user.role === 'super_admin') && user.isActive
  );
  const isSuperAdmin = Boolean(user && user.role === 'super_admin' && user.isActive);

  const hasPermission = useCallback(
    (permission: AdminPermissionKey) => {
      if (!user || !user.isActive) return false;
      if (user.role === 'super_admin') return true;
      if (user.role !== 'admin') return false;
      return Boolean(user.permissions?.[permission]);
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAdmin,
      isSuperAdmin,
      hasPermission,
      authError,
      googleEnabled,
      passwordResetEnabled,
      signInWithEmail,
      signInAsAdmin,
      signUpWithEmail,
      signInWithGoogle,
      completeOAuthToken,
      requestPasswordReset,
      resetPasswordWithToken,
      updateProfileName,
      updatePassword,
      signOut,
      refreshProfile,
    }),
    [
      user,
      isLoading,
      isAdmin,
      isSuperAdmin,
      hasPermission,
      authError,
      googleEnabled,
      passwordResetEnabled,
      signInWithEmail,
      signInAsAdmin,
      signUpWithEmail,
      signInWithGoogle,
      completeOAuthToken,
      requestPasswordReset,
      resetPasswordWithToken,
      updateProfileName,
      updatePassword,
      signOut,
      refreshProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
