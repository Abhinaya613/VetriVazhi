import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile } from '../types/index';
import { api, setAuthToken } from '../services/api';
import {
  clearGuestBeneficiarySelection,
  getGuestBeneficiarySelection
} from '../utils/beneficiaryOptions';

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  loading: boolean;
  login: (credentials: { email: string; password: string; rememberMe?: boolean }) => Promise<{ success: boolean; user?: UserProfile; message?: string }>;
  adminLogin: (credentials: { username: string; password: string }) => Promise<{ success: boolean; user?: UserProfile; message?: string }>;
  register: (userData: any) => Promise<{ success: boolean; user?: UserProfile; message?: string }>;
  logout: () => Promise<void>;
  updateUserProfile: (profileData: Partial<UserProfile>) => Promise<boolean>;
  refreshUser: () => Promise<void>;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Enforce zero sensitive token storage in browser localStorage/sessionStorage
  useEffect(() => {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('vetrivazhi_token');
      localStorage.removeItem('vetrivazhi_user');
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem('vetrivazhi_token');
      sessionStorage.removeItem('vetrivazhi_user');
    }
  }, []);

  const refreshUser = async () => {
    try {
      setLoading(true);
      const data = await api.auth.getMe();
      if (data && data.success && data.user) {
        setUser(data.user);
        if (data.token) {
          setToken(data.token);
          setAuthToken(data.token);
        }
      } else {
        setUser(null);
        setToken(null);
        setAuthToken(null);
      }
    } catch {
      setUser(null);
      setToken(null);
      setAuthToken(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (credentials: { email: string; password: string; rememberMe?: boolean }) => {
    try {
      const data = await api.auth.login(credentials);
      if (data && data.success && data.user) {
        if (data.token) {
          setToken(data.token);
          setAuthToken(data.token);
        }
        let resolvedUser = data.user;
        const guestCats = getGuestBeneficiarySelection();
        if (guestCats.length > 0 && resolvedUser.role !== 'admin') {
          try {
            const merged = Array.from(
              new Set([...(resolvedUser.beneficiaryCategories || []), ...guestCats])
            );
            const updated = await api.profile.update({ beneficiaryCategories: merged });
            if (updated?.success && updated.user) {
              resolvedUser = updated.user;
            }
          } catch {
            // keep login resilient if profile sync fails
          } finally {
            clearGuestBeneficiarySelection();
          }
        }
        setUser(resolvedUser);
        return { success: true, user: resolvedUser };
      }
      return { success: false, message: data?.message || 'Invalid email or password.' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Login failed. Please check your credentials.' };
    }
  };

  const adminLogin = async (credentials: { username: string; password: string }) => {
    try {
      const data = await api.auth.adminLogin(credentials);
      if (data && data.success && data.user && data.user.role === 'admin') {
        if (data.token) {
          setToken(data.token);
          setAuthToken(data.token);
        }
        setUser(data.user);
        return { success: true, user: data.user };
      }
      return { success: false, message: data?.message || 'Invalid admin username or password.' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Invalid admin username or password.' };
    }
  };

  const register = async (userData: any) => {
    try {
      const data = await api.auth.register(userData);
      if (data && data.success && data.user) {
        if (data.token) {
          setToken(data.token);
          setAuthToken(data.token);
        }
        let resolvedUser = data.user;
        const guestCats = getGuestBeneficiarySelection();
        if (guestCats.length > 0 && resolvedUser.role !== 'admin') {
          try {
            const merged = Array.from(
              new Set([...(resolvedUser.beneficiaryCategories || []), ...guestCats])
            );
            const updated = await api.profile.update({ beneficiaryCategories: merged });
            if (updated?.success && updated.user) {
              resolvedUser = updated.user;
            }
          } catch {
            // keep registration resilient
          } finally {
            clearGuestBeneficiarySelection();
          }
        }
        setUser(resolvedUser);
        return { success: true, user: resolvedUser };
      }
      return { success: false, message: data?.message || 'Registration failed.' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Network error during registration.' };
    }
  };

  const logout = async () => {
    try {
      if (user?.role === 'admin') {
        await api.auth.adminLogout();
      } else {
        await api.auth.logout();
      }
    } catch (err) {
      console.warn('Logout notification:', err);
    } finally {
      setToken(null);
      setAuthToken(null);
      setUser(null);
    }
  };

  const updateUserProfile = async (profileData: Partial<UserProfile>): Promise<boolean> => {
    try {
      const res = await api.profile.update(profileData);
      if (res && res.success && res.user) {
        setUser(res.user);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Error updating user profile:', err);
      return false;
    }
  };

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        adminLogin,
        register,
        logout,
        updateUserProfile,
        refreshUser,
        isAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
