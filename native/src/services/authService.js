// Shared Authentication Service for PrepMark Native
// Uses the exact same contracts, endpoints, and permission evaluation as Client/src/context/AuthContext.jsx

import { apiClient } from './apiClient';
import { TokenStorage } from '../storage/tokenStorage';

export const AuthService = {
  /**
   * Log in user with email and password
   * Hits POST /api/auth/login
   */
  async login(email, password) {
    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    const trimmedEmail = email.trim().toLowerCase();
    const result = await apiClient('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: trimmedEmail, password }),
    });

    if (result?.success && result?.token) {
      await TokenStorage.setToken(result.token);
      await TokenStorage.setUser(result.user);
      return result;
    }

    throw new Error(result?.message || 'Authentication failed');
  },

  /**
   * Log out user
   * Hits POST /api/auth/logout and purges local credentials
   */
  async logout() {
    try {
      await apiClient('/api/auth/logout', { method: 'POST' }).catch(() => {});
    } catch (_) {
      // Continue clearing local state even if server logout times out
    } finally {
      await TokenStorage.clear();
    }
  },

  /**
   * Evaluates permission hierarchy identical to Client/src/context/AuthContext.jsx
   */
  hasPermission(key, role, permissions = []) {
    if (!key) return true;
    if (role === 'superadmin') return true;
    if (permissions.includes('full_access')) return true;

    if (Array.isArray(key)) {
      return key.some((k) => AuthService.hasPermission(k, role, permissions));
    }

    if (key === 'manage_students' && permissions.includes('manage_users')) {
      return true;
    }

    return permissions.includes(key);
  },

  /**
   * Checks if user has admin privileges
   */
  isAdminUser(role) {
    return role === 'admin' || role === 'superadmin';
  },
};
