import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { History, Loader2, Save, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { usePortalSettings } from '@/hooks/usePortalSettings';
import {
  fetchRecentActivityLogs,
  updatePortalSettings,
} from '@/services/adminService';
import type { ActivityLogWithDetails } from '@/types/api';
import { formatAppError } from '@/utils/errors';
import { formatDateTime } from '@/utils/format';
import {
  portalSettingsSchema,
  type PortalSettingsFormValues,
} from '@/utils/validation';

export function AdminSettings() {
  const { settings, reload: reloadSettings } = usePortalSettings();
  const [logs, setLogs] = useState<ActivityLogWithDetails[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [saving, setSaving] = useState(false);

  const form = useForm<PortalSettingsFormValues>({
    resolver: zodResolver(portalSettingsSchema),
    values: {
      portalName: settings.portalName,
      contactEmail: settings.contactEmail,
      contactPhone: settings.contactPhone,
      officeHours: settings.officeHours,
      communityNotice: settings.communityNotice,
      allowAnonymousReporting: settings.allowAnonymousReporting,
    },
  });

  const loadLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const data = await fetchRecentActivityLogs({ limit: 30 });
      setLogs(data);
    } catch {
      setLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleSave = async (values: PortalSettingsFormValues) => {
    setSaving(true);
    try {
      await updatePortalSettings(values);
      await reloadSettings();
      toast.success('Portal settings saved.');
    } catch (err) {
      toast.error(formatAppError(err, 'Failed to update portal settings.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Portal Settings & Audit Log"
      subtitle="Configure community contact details, notices, and review recent audit activity"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="card-elevated p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-[#E5EAE6] pb-4">
            <ShieldCheck className="h-5 w-5 text-[#1B4332]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#1F2937]">Portal Configuration</h2>
              <p className="text-xs text-[#6B7280]">
                Updates reflect across the public Footer, Contact page, and Reporting form.
              </p>
            </div>
          </div>

          <form
            onSubmit={form.handleSubmit(handleSave)}
            className="mt-5 space-y-4"
            noValidate
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                Portal Display Name
              </label>
              <input
                type="text"
                {...form.register('portalName')}
                className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Support Email
                </label>
                <input
                  type="email"
                  {...form.register('contactEmail')}
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
                {form.formState.errors.contactEmail ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {form.formState.errors.contactEmail.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Helpdesk Phone (Optional)
                </label>
                <input
                  type="text"
                  {...form.register('contactPhone')}
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                Review Hours
              </label>
              <input
                type="text"
                {...form.register('officeHours')}
                className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                Community Announcement Banner (Optional)
              </label>
              <textarea
                rows={2}
                placeholder="Leave blank to hide banner..."
                {...form.register('communityNotice')}
                className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2.5 rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3.5 text-xs font-medium text-[#1F2937]">
              <input
                type="checkbox"
                {...form.register('allowAnonymousReporting')}
                className="h-4 w-4 rounded text-[#1B4332]"
              />
              Allow devotees to hide identity from normal department members
            </label>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#23533F] disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5 text-[#D4AF37]" />
                )}
                Save Settings
              </button>
            </div>
          </form>
        </div>

        <div className="card-elevated p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-4">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-[#52796F]" aria-hidden="true" />
              <div>
                <h2 className="text-base font-bold text-[#1F2937]">Recent Audit Activity</h2>
                <p className="text-xs text-[#6B7280]">
                  Immutable log of administrative & report actions stored in MongoDB
                </p>
              </div>
            </div>
          </div>

          {loadingLogs ? (
            <p className="py-10 text-center text-xs text-[#6B7280]">
              Loading audit trail...
            </p>
          ) : logs.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#6B7280]">
              No activity log entries recorded yet.
            </p>
          ) : (
            <div className="mt-4 max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
              {logs.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#E8F1EC] px-2 py-0.5 font-mono text-[11px] font-bold text-[#1B4332]">
                        {entry.entityLabel}
                      </span>
                      <span className="font-semibold text-[#1F2937]">{entry.action}</span>
                    </div>
                    <span className="text-[11px] text-[#6B7280]">
                      {formatDateTime(entry.createdAt)}
                    </span>
                  </div>
                  {entry.oldValue || entry.newValue ? (
                    <p className="mt-1 text-[#4B5563]">
                      {entry.oldValue ? `${entry.oldValue} → ` : ''}
                      <span className="font-medium text-[#1B4332]">{entry.newValue}</span>
                    </p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-[#6B7280]">
                    Actor: {entry.actorName}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
