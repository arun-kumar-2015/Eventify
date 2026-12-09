import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const BACKEND_ORIGIN = API_BASE_URL.startsWith('http')
  ? API_BASE_URL.replace(/\/api\/?$/, '')
  : '';

export const resolveAssetUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${BACKEND_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('eventify_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const msg = String(error.response?.data?.message || '').toLowerCase();
    const isAuthEndpoint = error.config?.url?.includes('/auth/');
    if (!isAuthEndpoint && (status === 401 || (status === 403 && msg.includes('deactivated')))) {
      localStorage.removeItem('eventify_token');
      localStorage.removeItem('eventify_user');
      localStorage.removeItem('eventify_org');
    }
    return Promise.reject(error);
  }
);

export default api;
