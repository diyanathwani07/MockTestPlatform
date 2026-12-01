// API Configuration for PrepMark Native
// Supports Render cloud backend and local development backend via ADB reverse tunnel

export const API_CONFIG = {
  // Production / Staging Render backend
  PROD_URL: 'https://mocktestplatform.onrender.com',
  // Local Express backend (mapped over USB via adb reverse tcp:5000 tcp:5000)
  LOCAL_URL: 'http://localhost:5000',
  // Active backend URL
  BASE_URL: 'https://mocktestplatform.onrender.com',
  TIMEOUT_MS: 15000,
};

export function getApiUrl(endpoint = '') {
  const base = API_CONFIG.BASE_URL.replace(/\/+$/, '');
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${base}${path}`;
}
