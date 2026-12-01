import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Send cookies with requests
  timeout: 10000,
});

// Request interceptor to attach JWT token if saved in localStorage fallback
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Response interceptor to handle expired sessions/401 Unauthorized for admin routes
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath.startsWith('/admin') && currentPath !== '/admin/login') {
        localStorage.removeItem('token');
        window.location.href = `/admin/login?redirect=${encodeURIComponent(currentPath)}`;
      }
    }
    return Promise.reject(error);
  }
);

export const getHealthStatus = async () => {
  try {
    const response = await api.get('/health');
    return response.data;
  } catch (error) {
    console.error('Error fetching health status:', error);
    throw error;
  }
};

// Global cache for static/semi-static endpoints to prevent duplicate requests
const originalGet = api.get;
let categoryPromise = null;
let categoryCacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

api.get = function (url, config) {
  if (url === '/categories') {
    const now = Date.now();
    if (categoryPromise && (now - categoryCacheTime < CACHE_TTL)) {
      return categoryPromise;
    }
    categoryPromise = originalGet.call(this, url, config).catch(err => {
      categoryPromise = null; // reset on error so next call retries
      throw err;
    });
    categoryCacheTime = now;
    return categoryPromise;
  }
  return originalGet.call(this, url, config);
};

export default api;
