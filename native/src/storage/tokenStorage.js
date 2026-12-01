// Persistent token and session storage adapter
// Designed with an async storage interface for compatibility with React Native and future expo-secure-store

let memoryStore = {
  token: null,
  user: null,
  role: null,
  permissions: [],
};

export const TokenStorage = {
  async setToken(token) {
    memoryStore.token = token;
  },

  async getToken() {
    return memoryStore.token;
  },

  async setUser(user) {
    memoryStore.user = user;
    if (user) {
      memoryStore.role = user.role || null;
      memoryStore.permissions = user.permissions || [];
    } else {
      memoryStore.role = null;
      memoryStore.permissions = [];
    }
  },

  async getUser() {
    return memoryStore.user;
  },

  async getRole() {
    return memoryStore.role;
  },

  async getPermissions() {
    return memoryStore.permissions;
  },

  async clear() {
    memoryStore = {
      token: null,
      user: null,
      role: null,
      permissions: [],
    };
  },
};
