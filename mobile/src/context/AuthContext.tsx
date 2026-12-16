import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SplashScreen from 'expo-splash-screen';
import { API_URL } from '../config/api';
import { apiClient, TOKEN_STORAGE_KEY, extractErrorMessage } from '../services/apiClient';
import { connectSocket, disconnectSocket } from '../services/socket';
import { Address, User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  initializing: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (payload: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }) => Promise<void>;
  adminSignIn: (email: string, password: string) => Promise<void>;
  updateProfile: (payload: {
    name?: string;
    phone?: string;
    address?: Address;
  }) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(true);

  const persistSession = useCallback(async (nextToken: string, nextUser: User) => {
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    setToken(nextToken);
    setUser(nextUser);
    connectSocket(nextToken);
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
    disconnectSocket();
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    let mounted = true;

    // Wake up Render free-tier server immediately when the app opens
    fetch(`${API_URL}/health`).catch(() => {});

    async function restoreSession() {
      try {
        const storedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
        if (!storedToken) {
          return;
        }
        const res = await apiClient.get<{ user: User }>('/auth/me');
        if (mounted && res.data?.user) {
          setToken(storedToken);
          setUser(res.data.user);
          connectSocket(storedToken);
        }
      } catch (err) {
        // Only clear token on explicit 401/403 auth failure, not transient server wake-up errors
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 401 || status === 403) {
          await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
        }
      } finally {
        if (mounted) {
          setInitializing(false);
          SplashScreen.hideAsync().catch(() => {});
        }
      }
    }
    restoreSession();
    return () => {
      mounted = false;
      disconnectSocket();
    };
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await apiClient.post<{ token: string; user: User }>('/auth/login', {
          email: email.trim(),
          password,
        });
        await persistSession(res.data.token, res.data.user);
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Unable to sign in'));
      }
    },
    [persistSession]
  );

  const signUp = useCallback(
    async (payload: { name: string; email: string; password: string; phone?: string }) => {
      try {
        const res = await apiClient.post<{ token: string; user: User }>('/auth/register', {
          ...payload,
          email: payload.email.trim(),
          name: payload.name.trim(),
        });
        await persistSession(res.data.token, res.data.user);
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Unable to create account'));
      }
    },
    [persistSession]
  );

  const adminSignIn = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await apiClient.post<{ token: string; user: User }>('/auth/admin/login', {
          email: email.trim(),
          password,
        });
        if (res.data.user.role !== 'admin') {
          throw new Error('Access denied: Admin privileges required.');
        }
        await persistSession(res.data.token, res.data.user);
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Unable to authenticate administrator'));
      }
    },
    [persistSession]
  );

  const updateProfile = useCallback(
    async (payload: { name?: string; phone?: string; address?: Address }) => {
      try {
        const res = await apiClient.put<{ user: User }>('/auth/me', payload);
        setUser(res.data.user);
      } catch (err) {
        throw new Error(extractErrorMessage(err, 'Failed to update profile'));
      }
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        initializing,
        signIn,
        signUp,
        adminSignIn,
        updateProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
