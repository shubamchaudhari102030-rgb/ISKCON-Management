import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Plus,
  Shield,
  ShieldCheck,
  Sliders,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal } from '@/components/common/ConfirmModal';
import { ErrorState } from '@/components/common/ErrorState';
import { CardListSkeleton } from '@/components/common/LoadingSkeleton';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { useAuth } from '@/contexts/AuthContext';
import {
  createAdminAccount,
  fetchAdminsList,
  updateAdminAccount,
} from '@/services/adminService';
import type { AdminPermissionKey, AdminPermissions, UserProfile } from '@/types/api';
import { ADMIN_PERMISSION_LABELS } from '@/utils/constants';
import { formatAppError } from '@/utils/errors';
import { formatDateShort } from '@/utils/format';

const DEFAULT_PERMS: AdminPermissions = {
  manageReports: true,
  manageSuggestions: true,
  manageDepartments: true,
  manageUsers: true,
  manageAnnouncements: true,
  viewAnalytics: true,
  viewActivityLogs: false,
  manageSettings: false,
};

const PERMISSION_KEYS = Object.keys(ADMIN_PERMISSION_LABELS) as AdminPermissionKey[];

export function ManageAdmins() {
  const { user: currentUser } = useAuth();
  const [admins, setAdmins] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create Admin modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [createPerms, setCreatePerms] = useState<AdminPermissions>({ ...DEFAULT_PERMS });
  const [saving, setSaving] = useState(false);

  // Edit Permissions modal
  const [editingAdmin, setEditingAdmin] = useState<UserProfile | null>(null);
  const [editPerms, setEditPerms] = useState<AdminPermissions>({ ...DEFAULT_PERMS });

  // Confirmation dialog
  const [confirmToggle, setConfirmToggle] = useState<UserProfile | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAdmins = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAdminsList();
      setAdmins(data);
    } catch (err) {
      setError(formatAppError(err, 'Failed to load administrator accounts.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdmins();
  }, [loadAdmins]);

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createAdminAccount({
        fullName,
        email,
        password,
        permissions: createPerms,
        isActive: true,
      });
      toast.success(`Administrator account created for ${email.trim().toLowerCase()}.`);
      setShowCreateModal(false);
      setFullName('');
      setEmail('');
      setPassword('');
      setCreatePerms({ ...DEFAULT_PERMS });
      await loadAdmins();
    } catch (err) {
      toast.error(formatAppError(err, 'Unable to create administrator account.'));
    } finally {
      setSaving(false);
    }
  };

  const openPermEditor = (target: UserProfile) => {
    setEditingAdmin(target);
    setEditPerms({ ...DEFAULT_PERMS, ...(target.permissions || {}) });
  };

  const handleSavePermissions = async () => {
    if (!editingAdmin) return;
    setSaving(true);
    try {
      await updateAdminAccount(editingAdmin.id, { permissions: editPerms });
      toast.success(`Permissions updated for ${editingAdmin.fullName}.`);
      setEditingAdmin(null);
      await loadAdmins();
    } catch (err) {
      toast.error(formatAppError(err, 'Failed to update permissions.'));
    } finally {
      setSaving(false);
    }
  };

  const executeToggleActive = async () => {
    if (!confirmToggle) return;
    setBusyId(confirmToggle.id);
    try {
      await updateAdminAccount(confirmToggle.id, {
        isActive: !confirmToggle.isActive,
      });
      toast.success(
        confirmToggle.isActive
          ? `${confirmToggle.fullName} deactivated.`
          : `${confirmToggle.fullName} activated.`
      );
      setConfirmToggle(null);
      await loadAdmins();
    } catch (err) {
      toast.error(formatAppError(err, 'Unable to change administrator status.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout
      title="Admin Role & Permission Management"
      subtitle="Super Admin control center: create administrators, assign granular permissions, and manage admin access"
      actions={
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#23533F]"
        >
          <Plus className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
          Create Admin Account
        </button>
      }
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-[#E9D796] bg-[#FDFBF2] p-4 text-xs text-[#1B4332]">
          <ShieldCheck className="mr-1.5 inline h-4 w-4 text-[#B89322]" />
          Only <strong>Super Admins</strong> can create Admin accounts or modify permissions.
          Public registration always assigns normal user privileges.
        </div>

        {isLoading ? (
          <CardListSkeleton rows={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadAdmins()} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {admins.map((adm) => {
              const isSelf = adm.id === currentUser?.id;
              const isSuper = adm.role === 'super_admin';
              return (
                <div key={adm.id} className="card-elevated flex flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-bold text-[#1F2937]">
                            {adm.fullName}
                            {isSelf ? (
                              <span className="ml-1.5 text-xs font-normal text-[#52796F]">
                                (You)
                              </span>
                            ) : null}
                          </h2>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              isSuper
                                ? 'bg-[#1B4332] text-[#D4AF37]'
                                : 'bg-[#FAF3DC] text-[#8F6F12]'
                            }`}
                          >
                            <Shield className="h-3 w-3" />
                            {isSuper ? 'Super Admin' : 'Admin'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#6B7280]">{adm.email}</p>
                        <p className="mt-0.5 text-[11px] text-[#6B7280]">
                          Added {formatDateShort(adm.createdAt)}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          adm.isActive
                            ? 'bg-[#F0FDF4] text-[#16A34A]'
                            : 'bg-[#FEF2F2] text-[#DC2626]'
                        }`}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {adm.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="mt-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                        Granted Permissions
                      </p>
                      {isSuper ? (
                        <p className="mt-1.5 text-xs font-medium text-[#1B4332]">
                          Unrestricted Super Admin access across all portal capabilities.
                        </p>
                      ) : (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {PERMISSION_KEYS.map((key) => {
                            const granted = Boolean(adm.permissions?.[key]);
                            return (
                              <span
                                key={key}
                                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${
                                  granted
                                    ? 'border-emerald-200 bg-[#F2F7F4] text-[#1B4332]'
                                    : 'border-[#E5EAE6] bg-stone-50 text-[#9CA3AF] line-through'
                                }`}
                              >
                                {ADMIN_PERMISSION_LABELS[key].label}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {!isSelf ? (
                    <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-[#E5EAE6] pt-3">
                      {!isSuper ? (
                        <button
                          type="button"
                          onClick={() => openPermEditor(adm)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAE6] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B4332] hover:bg-[#F2F7F4]"
                        >
                          <Sliders className="h-3.5 w-3.5" />
                          Edit Permissions
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busyId === adm.id}
                        onClick={() => setConfirmToggle(adm)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                          adm.isActive
                            ? 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-red-100'
                            : 'border-green-200 bg-[#F0FDF4] text-[#16A34A] hover:bg-green-100'
                        }`}
                      >
                        {adm.isActive ? (
                          <>
                            <UserX className="h-3.5 w-3.5" />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            Activate
                          </>
                        )}
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Admin Account Modal */}
      {showCreateModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowCreateModal(false)}
        >
          <div
            className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
              <h2 className="text-base font-bold text-[#1B4332]">
                Create Administrator Account
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F2F7F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateAdmin(e)} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Full Name <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Prabhu / Coordinator Name"
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Admin Email <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="dept.admin@iskcon.org"
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                    Initial Password <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars + number"
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                  Assign Permissions
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {PERMISSION_KEYS.map((key) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-2.5 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={createPerms[key]}
                        onChange={(e) =>
                          setCreatePerms((prev) => ({
                            ...prev,
                            [key]: e.target.checked,
                          }))
                        }
                        className="mt-0.5 h-3.5 w-3.5 rounded text-[#1B4332]"
                      />
                      <div>
                        <p className="font-semibold text-[#1F2937]">
                          {ADMIN_PERMISSION_LABELS[key].label}
                        </p>
                        <p className="text-[10px] text-[#6B7280]">
                          {ADMIN_PERMISSION_LABELS[key].description}
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-[#E5EAE6] px-4 py-2 text-xs font-semibold text-[#4B5563]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-5 py-2 text-xs font-semibold text-white hover:bg-[#23533F]"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Create Admin Account
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* Edit Permissions Modal */}
      {editingAdmin ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingAdmin(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
              <div>
                <h2 className="text-base font-bold text-[#1B4332]">
                  Permissions: {editingAdmin.fullName}
                </h2>
                <p className="text-xs text-[#6B7280]">{editingAdmin.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F2F7F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {PERMISSION_KEYS.map((key) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-2.5 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={editPerms[key]}
                    onChange={(e) =>
                      setEditPerms((prev) => ({
                        ...prev,
                        [key]: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-3.5 w-3.5 rounded text-[#1B4332]"
                  />
                  <div>
                    <p className="font-semibold text-[#1F2937]">
                      {ADMIN_PERMISSION_LABELS[key].label}
                    </p>
                    <p className="text-[10px] text-[#6B7280]">
                      {ADMIN_PERMISSION_LABELS[key].description}
                    </p>
                  </div>
                </label>
              ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingAdmin(null)}
                className="rounded-xl border border-[#E5EAE6] px-4 py-2 text-xs font-semibold text-[#4B5563]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSavePermissions()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-5 py-2 text-xs font-semibold text-white hover:bg-[#23533F]"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Save Permissions
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={Boolean(confirmToggle)}
        title={
          confirmToggle?.isActive
            ? `Deactivate Admin "${confirmToggle.fullName}"?`
            : `Activate Admin "${confirmToggle?.fullName ?? ''}"?`
        }
        description={
          confirmToggle?.isActive
            ? 'Deactivating revokes administrative access immediately.'
            : 'Reactivating restores this administrator account.'
        }
        confirmLabel={confirmToggle?.isActive ? 'Deactivate Admin' : 'Activate Admin'}
        variant={confirmToggle?.isActive ? 'danger' : 'primary'}
        busy={Boolean(busyId)}
        onCancel={() => setConfirmToggle(null)}
        onConfirm={() => void executeToggleActive()}
      />
    </AdminLayout>
  );
}
