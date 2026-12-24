const TOKEN_STORAGE_KEY = 'iskcon_voice_jwt';
const DEFAULT_DEV_API_URL = 'http://localhost:5000/api';

export function normalizeApiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/\/api$/i.test(trimmed)) {
    return trimmed;
  }
  return `${trimmed}/api`;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]'
  );
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  if (configured) {
    return normalizeApiBaseUrl(configured);
  }
  if (import.meta.env.PROD) {
    return '';
  }
  return DEFAULT_DEV_API_URL;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage restriction
  }
}

export class ApiClientError extends Error {
  status: number;
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

function getDefaultHttpErrorMessage(status: number): string {
  if (status === 401) {
    return 'Authentication required or session expired. Please sign in again.';
  }
  if (status === 403) {
    return 'You do not have permission to perform this action.';
  }
  if (status === 404) {
    return 'The requested API endpoint or record was not found.';
  }
  if (status === 502 || status === 503 || status === 504) {
    return 'The backend service is temporarily unavailable or waking up. Please try again in a moment.';
  }
  if (status >= 500) {
    return 'The server encountered an internal error. Please try again shortly.';
  }
  return `Request failed with status ${status}.`;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  isFormData?: boolean;
  auth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', body, isFormData = false, auth = true } = options;
  const headers: Record<string, string> = {};

  if (!isFormData && body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    throw new ApiClientError(
      0,
      'Frontend API URL (VITE_API_URL) is not configured for production. Set VITE_API_URL to your deployed backend URL (ending in /api) and redeploy.',
      'MISSING_API_URL'
    );
  }

  if (!isValidHttpUrl(baseUrl)) {
    throw new ApiClientError(
      0,
      'Frontend API URL (VITE_API_URL) is invalid. It must start with http:// or https:// and point to your backend API.',
      'INVALID_API_URL'
    );
  }

  if (
    typeof window !== 'undefined' &&
    !isLocalHostname(window.location.hostname) &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(baseUrl)
  ) {
    throw new ApiClientError(
      0,
      'Frontend is configured to call a localhost backend URL in production. Set VITE_API_URL to your deployed backend URL (ending in /api) and redeploy.',
      'LOCALHOST_API_URL'
    );
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiClientError(
      0,
      'Unable to reach the backend API server (network or CORS failure). Verify the backend is running, VITE_API_URL ends with /api, and CLIENT_URL allows this frontend origin.',
      'NETWORK_ERROR'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    if (response.status === 401 && auth && getStoredToken()) {
      const code = data?.code;
      if (code === 'INVALID_TOKEN' || code === 'UNAUTHORIZED') {
        setStoredToken(null);
      }
    }

    throw new ApiClientError(
      response.status,
      data?.error || getDefaultHttpErrorMessage(response.status),
      data?.code
    );
  }

  return data as T;
}
