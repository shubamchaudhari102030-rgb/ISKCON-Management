import { apiRequest } from '@/lib/apiClient';
import type { Suggestion, SuggestionStatus } from '@/types/api';

export interface CreateSuggestionPayload {
  departmentId: string;
  title: string;
  description: string;
  anonymous: boolean;
}

export async function submitSuggestion(
  payload: CreateSuggestionPayload
): Promise<Suggestion> {
  const res = await apiRequest<{ suggestion: Suggestion }>('/suggestions', {
    method: 'POST',
    body: {
      departmentId: payload.departmentId,
      title: payload.title.trim(),
      description: payload.description.trim(),
      anonymous: Boolean(payload.anonymous),
    },
  });
  return res.suggestion;
}

export async function fetchMySuggestions(filters: {
  page: number;
  pageSize: number;
  search?: string;
  status?: SuggestionStatus | 'ALL';
  departmentId?: string | 'ALL';
}): Promise<{ suggestions: Suggestion[]; totalCount: number }> {
  const params = new URLSearchParams();
  params.set('page', String(filters.page));
  params.set('pageSize', String(filters.pageSize));
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.status && filters.status !== 'ALL') params.set('status', filters.status);
  if (filters.departmentId && filters.departmentId !== 'ALL') {
    params.set('departmentId', filters.departmentId);
  }
  return apiRequest<{ suggestions: Suggestion[]; totalCount: number }>(
    `/suggestions/my?${params.toString()}`
  );
}

export async function fetchAllSuggestionsAdmin(filters: {
  page: number;
  pageSize: number;
  search?: string;
  status?: SuggestionStatus | 'ALL';
  departmentId?: string | 'ALL';
}): Promise<{ suggestions: Suggestion[]; totalCount: number }> {
  const params = new URLSearchParams();
  params.set('page', String(filters.page));
  params.set('pageSize', String(filters.pageSize));
  if (filters.search?.trim()) params.set('search', filters.search.trim());
  if (filters.status && filters.status !== 'ALL') params.set('status', filters.status);
  if (filters.departmentId && filters.departmentId !== 'ALL') {
    params.set('departmentId', filters.departmentId);
  }
  return apiRequest<{ suggestions: Suggestion[]; totalCount: number }>(
    `/admin/suggestions?${params.toString()}`
  );
}

export async function updateAdminSuggestion(
  id: string,
  payload: {
    status?: SuggestionStatus;
    departmentId?: string;
    adminResponse?: string | null;
    internalRemarks?: string | null;
  }
): Promise<Suggestion> {
  const res = await apiRequest<{ suggestion: Suggestion }>(`/admin/suggestions/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return res.suggestion;
}
