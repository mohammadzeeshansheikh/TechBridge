import axios from 'axios';

// Token kept in memory (never localStorage/sessionStorage)
let inMemoryToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  inMemoryToken = token || null;
}

export function getAuthToken() {
  return inMemoryToken;
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor({ status, code, message, fieldErrors }) {
    super(message || 'Request failed');
    this.name = 'ApiError';
    this.status = status || 500;
    this.code = code || 'REQUEST_ERROR';
    this.fieldErrors = fieldErrors || null;
  }
}

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosClient.interceptors.request.use(
  (config) => {
    if (inMemoryToken) {
      config.headers.Authorization = `Bearer ${inMemoryToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosClient.interceptors.response.use(
  (response) => {
    const contentType = String(response?.headers?.['content-type'] || '').toLowerCase();
    if (
      typeof response.data === 'string' &&
      (contentType.includes('text/html') ||
        response.data.trim().toLowerCase().startsWith('<!doctype') ||
        response.data.trim().toLowerCase().startsWith('<html'))
    ) {
      return Promise.reject(
        new ApiError({
          status: 503,
          code: 'BACKEND_OFFLINE',
          message:
            'Spring Boot API is offline on http://localhost:8080. Start TechBridge_Backend in Eclipse IDE.',
        })
      );
    }
    return response.data;
  },
  (error) => {
    const res = error?.response;
    const payload = res?.data;

    if (res?.status === 401 && unauthorizedHandler && inMemoryToken) {
      unauthorizedHandler();
    }

    if (payload && typeof payload === 'object' && payload.message) {
      return Promise.reject(
        new ApiError({
          status: payload.status || res?.status || 500,
          code: payload.code || 'API_ERROR',
          message: payload.message,
          fieldErrors: payload.fieldErrors || null,
        })
      );
    }

    return Promise.reject(
      new ApiError({
        status: res?.status || 0,
        code: error?.code || 'NETWORK_ERROR',
        message: error?.message || 'Unable to connect to the server.',
      })
    );
  }
);

export function formatErrorMessage(err, fallback = 'Something went wrong.') {
  if (err instanceof ApiError) return err.message;
  if (err?.message) return err.message;
  return fallback;
}

export default axiosClient;
