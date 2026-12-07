import axios from 'axios';

export const http = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      axios.isAxiosError(err) && typeof err.response?.data?.error === 'string'
        ? err.response.data.error
        : err instanceof Error
          ? err.message
          : 'Request failed';
    return Promise.reject(new Error(message));
  },
);
