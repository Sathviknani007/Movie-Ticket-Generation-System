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
let cachedCsrfToken: string | null = null;
let cachedCsrfHeaderName = 'X-XSRF-TOKEN';

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export async function ensureCsrfToken(forceRefresh = false): Promise<string | null> {
  const cookieToken = readCookie('XSRF-TOKEN');
  if (!forceRefresh && (cookieToken || cachedCsrfToken)) {
    return cookieToken || cachedCsrfToken;
  }
  try {
    const response = await api.get<
      | { headerName?: string; token?: string }
      | ApiEnvelope<{ headerName?: string; token?: string }>
    >('/auth/csrf');
    const data = unwrapData(response.data);
    if (data?.headerName) {
      cachedCsrfHeaderName = data.headerName;
    }
    if (data?.token) {
      cachedCsrfToken = data.token;
    }
    return readCookie('XSRF-TOKEN') || cachedCsrfToken;
  } catch {
    return cookieToken || cachedCsrfToken;
  }
}

api.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toUpperCase();
  const url = config.url || '';
  const isMutating = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';
  const isCsrfExempt = url.includes('/auth/login') || url.includes('/auth/register');

  if (isMutating && !isCsrfExempt) {
    const token = readCookie('XSRF-TOKEN') || (await ensureCsrfToken(true));
    if (token) {
      config.headers = config.headers || {};
      config.headers[cachedCsrfHeaderName] = token;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError<ApiErrorPayload>) => {
    const status = error.response?.status;
    const originalConfig = error.config as (typeof error.config & { _csrfRetried?: boolean }) | undefined;
    const requestUrl = originalConfig?.url || '';
    const method = (originalConfig?.method || 'get').toUpperCase();
    const isMutating = method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE';

    if (status === 403 && isMutating && originalConfig && !originalConfig._csrfRetried) {
      originalConfig._csrfRetried = true;
      const freshToken = await ensureCsrfToken(true);
      if (freshToken) {
        originalConfig.headers = originalConfig.headers || {};
        originalConfig.headers[cachedCsrfHeaderName] = freshToken;
        return api(originalConfig);
      }
    }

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

export function extractApiError(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): ApiErrorPayload {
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
      code: data?.code || data?.errorCode,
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
