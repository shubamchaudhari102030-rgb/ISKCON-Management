import { useCallback, useEffect, useState } from 'react';
import { apiRequest, getStoredToken } from '@/lib/apiClient';
import type { Department } from '@/types/api';
import { formatAppError } from '@/utils/errors';

interface UseDepartmentsOptions {
  activeOnly?: boolean;
}

export function useDepartments({ activeOnly = true }: UseDepartmentsOptions = {}) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadDepartments = useCallback(async () => {
    if (!getStoredToken()) {
      setDepartments([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await apiRequest<{ departments: Department[] }>(
        `/departments?activeOnly=${activeOnly ? 'true' : 'false'}`
      );
      setDepartments(res.departments ?? []);
    } catch (err) {
      setError(formatAppError(err, 'Unable to load departments.'));
      setDepartments([]);
    } finally {
      setIsLoading(false);
    }
  }, [activeOnly]);

  useEffect(() => {
    void loadDepartments();
  }, [loadDepartments]);

  return {
    departments,
    isLoading,
    error,
    reload: loadDepartments,
  };
}
