import axios, { AxiosRequestConfig } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config/api';

export const TOKEN_STORAGE_KEY = 'ar_pharmacy_token';

interface RetryConfig extends AxiosRequestConfig {
  _retried?: boolean;
}

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 65000,
});

apiClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config as RetryConfig | undefined;
    const status = error.response?.status;
    const isTransient =
      error.code === 'ECONNABORTED' ||
      error.code === 'ERR_NETWORK' ||
      status === 502 ||
      status === 503 ||
      status === 504;

    if (config && !config._retried && isTransient) {
      config._retried = true;
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return apiClient(config);
    }

    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(err)) {
    const serverMsg = (err.response?.data as { message?: string } | undefined)?.message;
    if (serverMsg) return serverMsg;
    if (err.code === 'ECONNABORTED') {
      return `Server took too long to respond at ${API_URL}. Please try again in a few seconds.`;
    }
    if (err.code === 'ERR_NETWORK' || err.message.includes('Network Error')) {
      return `Cannot reach server at ${API_URL}. Check your internet connection or verify the backend is awake.`;
    }
    return err.message || fallback;
  }
  if (err instanceof Error) {
    return err.message;
  }
  return fallback;
}
