import axios from 'axios';
import store from '@/store';
import router from '@/router';

const http = axios.create({
  baseURL: import.meta?.env?.VITE_API_BASE_URL || '/api',
  timeout: 10000,
});

http.interceptors.request.use((config) => {
  const token = store.state.token;
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (resp) => resp,
  (error) => {
    if (error.response?.status === 401) {
      store.dispatch('logout');
      if (router.currentRoute.value.path !== '/login') {
        router.push('/login');
      }
    }
    return Promise.reject(error);
  },
);

export default http;