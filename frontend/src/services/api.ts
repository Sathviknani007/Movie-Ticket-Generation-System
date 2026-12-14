import axios, { AxiosError, AxiosResponse } from 'axios';
import type { ApiEnvelope, ApiErrorPayload } from '../types';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

const api = axios.create({
  baseURL,
  withCredentials: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError<ApiErrorPayload>) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';

    const isAuthProbe =
      requestUrl.includes('/auth/me') ||
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthProbe && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  },
);

export function unwrapData<T>(payload: T | ApiEnvelope<T>): T {
  if (
    payload !== null &&
    typeof payload === 'object' &&
    'data' in payload &&
    (payload as ApiEnvelope<T>).data !== undefined
  ) {
    return (payload as ApiEnvelope<T>).data;
  }
  return payload as T;
}

export function extractApiError(error: unknown, fallback = 'Something went wrong. Please try again.'): ApiErrorPayload {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return {
        status: 0,
        message: 'Unable to reach the server. Please check your connection and try again.',
      };
    }

    const data = error.response.data as Partial<ApiErrorPayload> & {
      errors?: Record<string, string>;
      error?: string;
    };

    return {
      status: error.response.status,
      code: data?.code,
      message: data?.message || data?.error || error.message || fallback,
      fieldErrors: data?.fieldErrors || data?.errors,
      timestamp: data?.timestamp,
      path: data?.path,
    };
  }

  if (error instanceof Error) {
    return { message: error.message || fallback };
  }

  return { message: fallback };
}

export default api;
