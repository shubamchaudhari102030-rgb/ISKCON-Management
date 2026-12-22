import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/apiClient';
import type { PortalSettings } from '@/types/api';

const DEFAULT_SETTINGS: PortalSettings = {
  portalName: 'ISKCON VOICE',
  contactEmail: 'voice-support@iskconcommunity.org',
  contactPhone: '',
  officeHours: 'Daily, 9:00 AM – 6:00 PM',
  communityNotice: '',
  allowAnonymousReporting: true,
};

export function usePortalSettings() {
  const [settings, setSettings] = useState<PortalSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const reload = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiRequest<{ settings: PortalSettings }>(
        '/portal/settings',
        { auth: false }
      );
      if (res.settings) {
        setSettings(res.settings);
      }
    } catch {
      // keep safe defaults if backend is offline
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { settings, isLoading, reload };
}
