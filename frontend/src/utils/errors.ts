import { ApiClientError } from '@/lib/apiClient';

export function formatAppError(
  error: unknown,
  fallback = 'An unexpected error occurred.'
): string {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  if (error instanceof ApiClientError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message || fallback;
  }
  return fallback;
}
