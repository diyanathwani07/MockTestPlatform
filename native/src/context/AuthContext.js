// React Context Provider for PrepMark Native Authentication
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AuthService } from '../services/authService';
import { TokenStorage } from '../storage/tokenStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [role, setRole] = useState(null);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize session on mount
  useEffect(() => {
    async function initAuth() {
      try {
        const storedToken = await TokenStorage.getToken();
        const storedUser = await TokenStorage.getUser();
        const storedRole = await TokenStorage.getRole();
        const storedPermissions = await TokenStorage.getPermissions();

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(storedUser);
          setRole(storedRole);
          setPermissions(storedPermissions || []);
        }
      } catch (e) {
        console.error('Failed to initialize auth session:', e);
      } finally {
        setLoading(false);
      }
    }

    initAuth();
  }, []);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setError(null);
    try {
      const data = await AuthService.login(email, password);
      setToken(data.token);
      setUser(data.user);
      setRole(data.user.role);
      setPermissions(data.user.permissions || []);
      return data;
    } catch (err) {
      const msg = err.message || 'Login failed';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await AuthService.logout();
      setToken(null);
      setUser(null);
      setRole(null);
      setPermissions([]);
      setError(null);
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  const hasPermission = useCallback((key) => {
    return AuthService.hasPermission(key, role, permissions);
  }, [role, permissions]);

  const isAdminUser = useCallback(() => {
    return AuthService.isAdminUser(role);
  }, [role]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value = {
    user,
    token,
    role,
    permissions,
    isAuthenticated: !!token && !!user,
    loading,
    error,
    login,
    logout,
    hasPermission,
    isAdminUser,
    clearError,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
