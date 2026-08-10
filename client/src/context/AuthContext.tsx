import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { authApi, twoFactorApi } from '../services/api';
import { connectSocket, disconnectSocket } from '../services/socket';
import type { User } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<any>;
  completeTwoFactorLogin: (userId: string, tempToken: string, code: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const initAuth = useCallback(async () => {
    const storedToken = localStorage.getItem('flowchat_token');
    if (storedToken) {
      try {
        setToken(storedToken);
        const { user: userData } = await authApi.getMe();
        setUser(userData);
        connectSocket(storedToken);
      } catch {
        localStorage.removeItem('flowchat_token');
        setToken(null);
        disconnectSocket();
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => { initAuth(); }, [initAuth]);

  const login = async (email: string, password: string) => {
    const data = await authApi.login({ email, password });
    return data;
  };

  const completeTwoFactorLogin = async (userId: string, tempToken: string, code: string) => {
    // Verify 2FA code — backend now returns a real JWT token + user
    const result = await twoFactorApi.verify(userId, code);
    const { token: realToken, user: userData } = result as { token: string; user: User };

    localStorage.setItem('flowchat_token', realToken);
    setToken(realToken);
    setUser(userData);
    connectSocket(realToken);
  };

  const register = async (email: string, password: string, name: string) => {
    const data = await authApi.register({ email, password, name });
    localStorage.setItem('flowchat_token', data.token);
    setToken(data.token);
    setUser(data.user);
    connectSocket(data.token);
  };

  const logout = () => {
    localStorage.removeItem('flowchat_token');
    setToken(null);
    setUser(null);
    disconnectSocket();
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, completeTwoFactorLogin, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
