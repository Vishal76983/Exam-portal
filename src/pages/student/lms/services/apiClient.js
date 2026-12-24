import axios from 'axios';
import { STORAGE_KEYS, loadFromStorage, removeFromStorage } from '../utils/storage';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export const IS_DEMO_MODE =
  (import.meta.env.VITE_APP_MODE || 'demo').toLowerCase() !== 'api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    let token = loadFromStorage(STORAGE_KEYS.AUTH_SESSION, null)?.token;
    if (!token && typeof sessionStorage !== 'undefined') {
      try {
        const erpSession = JSON.parse(
          sessionStorage.getItem('streamline_auth_session') || 'null'
        );
        token = erpSession?.token || null;
      } catch {
        // Ignore sessionStorage read errors
      }
    }
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      removeFromStorage(STORAGE_KEYS.AUTH_SESSION);
    }
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred.';
    return Promise.reject(new Error(message));
  }
);

// Reusable HTTP verbs for Spring Boot REST API integration
export const apiGet = (url, params) => apiClient.get(url, { params });
export const apiPost = (url, data, config) => apiClient.post(url, data, config);
export const apiPut = (url, data, config) => apiClient.put(url, data, config);
export const apiDelete = (url) => apiClient.delete(url);

// Simulated network latency in Demo Mode for realistic skeleton loaders
export const demoDelay = (ms = 260) =>
  new Promise((resolve) => setTimeout(resolve, ms));
