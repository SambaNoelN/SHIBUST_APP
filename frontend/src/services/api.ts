import axios from 'axios';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ??
    'http://localhost:3000/api/v1',
});

api.interceptors.request.use((config) => {
  const accessToken = localStorage.getItem('shibust_access_token');
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem(
        'shibust_refresh_token',
      );

      if (refreshToken) {
        try {
          const response = await api.post('/auth/refresh', {
            refreshToken,
          });
          localStorage.setItem(
            'shibust_access_token',
            response.data.accessToken,
          );
          originalRequest.headers.Authorization =
            `Bearer ${response.data.accessToken}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem('shibust_access_token');
          localStorage.removeItem('shibust_refresh_token');
        }
      }
    }

    return Promise.reject(error);
  },
);

export default api;
