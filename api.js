import axios from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  withCredentials: true, // send/receive httpOnly auth cookies
});

// If a request fails with 401, try refreshing the access token once, then
// replay the original request. If refresh also fails, the caller (usually
// the AuthContext) is responsible for redirecting to /login.
let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;

    if (response?.status === 401 && !config._retried && !config.url.includes('/auth/')) {
      config._retried = true;
      try {
        refreshPromise = refreshPromise || api.post('/api/auth/refresh');
        await refreshPromise;
        refreshPromise = null;
        return api(config);
      } catch (refreshError) {
        refreshPromise = null;
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  }
);
