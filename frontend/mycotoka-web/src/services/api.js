import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5017/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// An expired or revoked token: sign out and explain why on the login page.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginCall = (error.config?.url || '').includes('/auth/login');
    if (error.response?.status === 401 && !isLoginCall && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      sessionStorage.setItem('sessionExpired', '1');
      window.location.assign('/login');
    }
    return Promise.reject(error);
  },
);

export default api;
