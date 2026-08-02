import axios from 'axios';
import { useAuthStore } from '../stores/authStore.js';
import { resolveUnauthorizedRedirect } from '../auth/unauthorizedRedirect.js';

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor: attach token from Zustand store
axiosClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

let refreshPromise = null;

// Response interceptor: auto logout on 401
axiosClient.interceptors.response.use(
  (response) => {
    return response.data; // Directly return response data for convenience
  },
  async (error) => {
    const request = error.config;
    const isUnauthorized = error.response?.status === 401;
    const isAuthRequest = request?.url?.startsWith('/auth/');
    const canRefresh =
      isUnauthorized &&
      !isAuthRequest &&
      !request?._sessionRetry &&
      useAuthStore.getState().isAuthenticated;

    if (canRefresh) {
      request._sessionRetry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = axiosClient.post('/auth/refresh').then((response) =>
            response.data.accessToken
          );
        }
        const accessToken = await refreshPromise;
        useAuthStore.getState().setToken(accessToken);
        request.headers.Authorization = `Bearer ${accessToken}`;
        return axiosClient(request);
      } catch {
        // Fall through to the shared redirect/logout policy.
      } finally {
        refreshPromise = null;
      }
    }

    if (isUnauthorized) {
      const redirect = resolveUnauthorizedRedirect({
        pathname: window.location.pathname,
        search: window.location.search,
        requestUrl: request?.url,
      });

      if (redirect) {
        useAuthStore.getState().logout();
        window.location.assign(redirect);
      }
    }
    return Promise.reject(error);
  }
);

export default axiosClient;
