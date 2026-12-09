import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, getAuthToken, setAuthToken } from '../services/apiClient';

export type AppRole = 'user' | 'admin';

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  role: 'admin';
  initials: string;
}

const AUTH_STORAGE_KEY = 'efik_hymns_admin_account';
const LEGACY_AUTH_KEY = 'efik_hymns_auth_user';

interface LoginResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: AppRole;
  };
  accessToken: string;
  refreshToken?: string;
}

interface AuthContextType {
  user: AdminAccount | null;
  role: AppRole;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loginAdmin: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase() || 'AD';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminAccount | null>(() => {
    try {
      // Remove any legacy fake "John Doe" session
      localStorage.removeItem(LEGACY_AUTH_KEY);
      const token = getAuthToken();
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      if (token && saved) {
        const parsed = JSON.parse(saved) as AdminAccount;
        if (parsed?.role === 'admin') {
          return parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
    return null;
  });

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [user]);

  const loginAdmin = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<LoginResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password }),
    });

    if (data.user.role !== 'admin') {
      setAuthToken(null);
      throw new Error('Only administrators can sign in here.');
    }

    setAuthToken(data.accessToken);
    setUser({
      id: data.user.id,
      name: data.user.name,
      email: data.user.email,
      role: 'admin',
      initials: computeInitials(data.user.name),
    });
  }, []);

  const logout = useCallback(() => {
    apiRequest('/api/v1/auth/logout', { method: 'POST' }).catch(() => {});
    setAuthToken(null);
    setUser(null);
  }, []);

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        role: isAdmin ? 'admin' : 'user',
        isAuthenticated: Boolean(user),
        isAdmin,
        loginAdmin,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
