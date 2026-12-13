import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { toast } from 'react-toastify';

import { Token } from './utils';
import {ApiRoute, HttpCode} from './const';

export const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';
const REQUEST_TIMEOUT = 5000;

export const createAPI = (): AxiosInstance => {
  const api = axios.create({
    baseURL: BACKEND_URL,
    timeout: REQUEST_TIMEOUT,
  });

  api.interceptors.request.use(
    (config: AxiosRequestConfig) => {
      const token = Token.get();
      const isAuthForm =
        config.method?.toLowerCase() === 'post' &&
        (config.url === ApiRoute.Login || config.url === ApiRoute.Register);

      if (token && !isAuthForm) {
        config.headers = {
          ...config.headers,
          Authorization: `Bearer ${token}`,
        };
      }

      return config;
    }
  );

  api.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
      const isExpiredSessionCheck =
        error.config?.method?.toLowerCase() === 'get' &&
        error.config?.url === ApiRoute.Login &&
        error.response?.status === HttpCode.NoAuth;

      if (!isExpiredSessionCheck) {
        toast.dismiss();
        toast.warn(error.response?.data?.message ?? error.message);
      }

      return Promise.reject(error);
    }
  );

  return api;
};
