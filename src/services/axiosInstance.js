import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || "https://api.ghostverse.ai";

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

export const setupAxiosInterceptors = (onLogout) => {
  const interceptor = api.interceptors.response.use(
    (response) => response,
    async (error) => {
      const originalRequest = error.config;

      // Check if the request was to an auth explicitly route where 401 is expected
      const isAuthRoute =
        originalRequest.url?.includes('/api/auth/login') ||
        originalRequest.url?.includes('/api/auth/signup') ||
        originalRequest.url?.includes('/api/auth/refresh-token');

      // If 401 and not already retried, and NOT an auth login/signup/refresh attempt
      if (error.response?.status === 401 && !originalRequest._retry && !isAuthRoute) {
        if (isRefreshing) {
          // If already refreshing, queue this request
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then(() => api(originalRequest))
            .catch((err) => Promise.reject(err));
        }

        originalRequest._retry = true;
        isRefreshing = true;

        try {
          await api.post('/api/auth/refresh-token');
          processQueue(null);
          isRefreshing = false;
          // Retry original request
          return api(originalRequest);
        } catch (refreshError) {
          processQueue(refreshError, null);
          isRefreshing = false;
          // Refresh failed, trigger logout
          if (onLogout) {
            onLogout();
          }
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    }
  );

  // Return cleanup function
  return () => {
    api.interceptors.response.eject(interceptor);
  };
};

export default api;
