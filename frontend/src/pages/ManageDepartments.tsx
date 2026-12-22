import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Power,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmModal } from '@/components/common/ConfirmModal';
import { ErrorState } from '@/components/common/ErrorState';
import { CardListSkeleton } from '@/components/common/LoadingSkeleton';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SuggestionStatusBadge } from '@/components/common/SuggestionStatusBadge';
import { AdminLayout } from '@/components/layout/AdminLayout';
import {
  createDepartment,
  fetchAdminDirectory,
  fetchDepartmentReportsAdmin,
  fetchDepartmentsWithCounts,
  updateDepartment,
} from '@/services/adminService';
import type {
  Department,
  DepartmentWithCounts,
  DirectoryMember,
  Report,
  Suggestion,
} from '@/types/api';
import { formatAppError } from '@/utils/errors';
import { formatDateShort } from '@/utils/format';

interface DepartmentModalState {
  mode: 'create' | 'edit';
  dept?: DepartmentWithCounts;
}

export function ManageDepartments() {
  const [departments, setDepartments] = useState<DepartmentWithCounts[]>([]);
  const [members, setMembers] = useState<DirectoryMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const [modal, setModal] = useState<DepartmentModalState | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [descInput, setDescInput] = useState('');
  const [inChargeInput, setInChargeInput] = useState('');
  const [isActiveInput, setIsActiveInput] = useState(true);
  const [saving, setSaving] = useState(false);

  const [confirmDeactivate, setConfirmDeactivate] =
    useState<DepartmentWithCounts | null>(null);

  const [deptDrilldown, setDeptDrilldown] = useState<{
    department: Department;
    reports: Report[];
    suggestions: Suggestion[];
  } | null>(null);
  const [loadingDrilldown, setLoadingDrilldown] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [deptRes, dirRes] = await Promise.all([
        fetchDepartmentsWithCounts(),
        fetchAdminDirectory().catch(() => [] as DirectoryMember[]),
      ]);
      setDepartments(deptRes);
      setMembers(dirRes);
    } catch (err) {
      setError(formatAppError(err, 'Failed to load departments.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setNameInput('');
    setDescInput('');
    setInChargeInput('');
    setIsActiveInput(true);
    setModal({ mode: 'create' });
  };

  const openEditModal = (dept: DepartmentWithCounts) => {
    setNameInput(dept.name);
    setDescInput(dept.description ?? '');
    setInChargeInput(dept.inChargeId ?? '');
    setIsActiveInput(dept.isActive);
    setModal({ mode: 'edit', dept });
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (nameInput.trim().length < 2) {
      toast.error('Department name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      if (modal?.mode === 'create') {
        await createDepartment({
          name: nameInput,
          description: descInput,
          inChargeId: inChargeInput || null,
          isActive: isActiveInput,
        });
        toast.success(`Department "${nameInput.trim()}" created.`);
      } else if (modal?.mode === 'edit' && modal.dept) {
        await updateDepartment(modal.dept.id, {
          name: nameInput,
          description: descInput,
          inChargeId: inChargeInput || null,
          isActive: isActiveInput,
        });
        toast.success(`Department "${nameInput.trim()}" updated.`);
      }

      setModal(null);
      await loadData();
    } catch (err) {
      toast.error(formatAppError(err, 'Unable to save department.'));
    } finally {
      setSaving(false);
    }
  };

  const executeToggleActive = async (dept: DepartmentWithCounts) => {
    try {
      await updateDepartment(dept.id, { isActive: !dept.isActive });
      toast.success(
        dept.isActive
          ? `"${dept.name}" deactivated.`
          : `"${dept.name}" activated and visible in reporting form.`
      );
      setConfirmDeactivate(null);
      await loadData();
    } catch (err) {
      toast.error(formatAppError(err, 'Failed to change department status.'));
    }
  };

  const openDepartmentReports = async (dept: DepartmentWithCounts) => {
    setLoadingDrilldown(true);
    try {
      const res = await fetchDepartmentReportsAdmin(dept.id);
      setDeptDrilldown(res);
    } catch (err) {
      toast.error(formatAppError(err, 'Unable to load department reports.'));
    } finally {
      setLoadingDrilldown(false);
    }
  };

  const filtered = departments.filter((d) => {
    const term = search.trim().toLowerCase();
    if (!term) return true;
    return (
      d.name.toLowerCase().includes(term) ||
      d.description.toLowerCase().includes(term) ||
      (d.inChargeName ?? '').toLowerCase().includes(term)
    );
  });

  return (
    <AdminLayout
      title="Department Management"
      subtitle="Configure the 14 official departments, performance stats, and assigned leads"
      actions={
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#23533F]"
        >
          <Plus className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
          Add Department
        </button>
      }
    >
      <div className="space-y-5">
        <div className="card-elevated flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search departments or in-charge..."
              aria-label="Search departments"
              className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2 pl-9 pr-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>
          <p className="text-xs text-[#6B7280]">
            Active departments appear dynamically in reporting & suggestion forms.
          </p>
        </div>

        {isLoading ? (
          <CardListSkeleton rows={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadData()} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((dept) => (
              <div
                key={dept.id}
                className={`card-elevated flex flex-col justify-between p-5 transition ${
                  dept.isActive ? 'bg-white' : 'bg-stone-50/80 opacity-85'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          dept.isActive
                            ? 'bg-[#E8F1EC] text-[#1B4332]'
                            : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        <Building2 className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-[#1F2937]">{dept.name}</h3>
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                            dept.isActive ? 'text-[#16A34A]' : 'text-[#6B7280]'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {dept.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void openDepartmentReports(dept)}
                        title="View department reports"
                        aria-label={`View reports for ${dept.name}`}
                        className="rounded-lg border border-[#E5EAE6] p-1.5 text-[#4B5563] transition hover:bg-[#F2F7F4] hover:text-[#1B4332]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(dept)}
                        title="Edit department"
                        aria-label={`Edit ${dept.name}`}
                        className="rounded-lg border border-[#E5EAE6] p-1.5 text-[#4B5563] transition hover:bg-[#F2F7F4] hover:text-[#1B4332]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          dept.isActive
                            ? setConfirmDeactivate(dept)
                            : void executeToggleActive(dept)
                        }
                        title={
                          dept.isActive ? 'Deactivate department' : 'Activate department'
                        }
                        aria-label={
                          dept.isActive
                            ? `Deactivate ${dept.name}`
                            : `Activate ${dept.name}`
                        }
                        className={`rounded-lg border px-2 py-1.5 text-xs font-semibold transition ${
                          dept.isActive
                            ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border-green-200 bg-green-50 text-[#16A34A] hover:bg-green-100'
                        }`}
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {dept.description ? (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#6B7280]">
                      {dept.description}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 space-y-1.5 border-t border-[#E5EAE6] pt-3 text-xs">
                  <div className="flex items-center justify-between text-[#4B5563]">
                    <span className="inline-flex items-center gap-1 text-[#6B7280]">
                      <UserCheck className="h-3.5 w-3.5 text-[#52796F]" />
                      In-Charge:
                    </span>
                    <span className="font-semibold text-[#1F2937]">
                      {dept.inChargeName ?? 'Unassigned'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B7280]">Reports & Suggestions:</span>
                    <span className="font-bold text-[#1B4332]">
                      {dept.totalReports} reports · {dept.totalSuggestions} ideas
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B7280]">Resolution Rate:</span>
                    <span className="font-semibold text-[#16A34A]">
                      {dept.resolutionRate}% ({dept.avgResolutionHours} hrs avg)
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-3">
              <h2 className="text-base font-bold text-[#1B4332]">
                {modal.mode === 'create' ? 'Add New Department' : 'Edit Department'}
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F2F7F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveModal(e)} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Department Name <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="e.g. Prasadam Seva"
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={descInput}
                  onChange={(e) => setDescInput(e.target.value)}
                  placeholder="Scope of departmental responsibilities..."
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1F2937]">
                  Department In-Charge
                </label>
                <select
                  value={inChargeInput}
                  onChange={(e) => setInChargeInput(e.target.value)}
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-2.5 text-sm focus:border-[#1B4332] focus:bg-white focus:outline-none"
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-[#1F2937]">
                <input
                  type="checkbox"
                  checked={isActiveInput}
                  onChange={(e) => setIsActiveInput(e.target.checked)}
                  className="h-4 w-4 rounded text-[#1B4332]"
                />
                Department is active and selectable in reporting form
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="rounded-xl border border-[#E5EAE6] px-4 py-2 text-xs font-semibold text-[#4B5563]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-5 py-2 text-xs font-semibold text-white hover:bg-[#23533F] disabled:opacity-60"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  {modal.mode === 'create' ? 'Create Department' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ConfirmModal
        open={Boolean(confirmDeactivate)}
        title={`Deactivate "${confirmDeactivate?.name ?? ''}"?`}
        description="Deactivating hides this department from new submissions while preserving all historical reports safely."
        confirmLabel="Deactivate Department"
        variant="danger"
        onCancel={() => setConfirmDeactivate(null)}
        onConfirm={() => {
          if (confirmDeactivate) void executeToggleActive(confirmDeactivate);
        }}
      />

      {loadingDrilldown || deptDrilldown ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeptDrilldown(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {loadingDrilldown || !deptDrilldown ? (
              <div className="flex items-center justify-center py-12 text-sm text-[#6B7280]">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading department submissions...
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between border-b border-[#E5EAE6] pb-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#1B4332]">
                      {deptDrilldown.department.name}
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      {deptDrilldown.reports.length} reports ·{' '}
                      {deptDrilldown.suggestions.length} suggestions
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeptDrilldown(null)}
                    className="rounded-lg p-1 text-[#6B7280] hover:bg-[#F2F7F4]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-4">
                  {deptDrilldown.reports.length === 0 &&
                  deptDrilldown.suggestions.length === 0 ? (
                    <p className="py-8 text-center text-xs text-[#6B7280]">
                      No reports or suggestions submitted to this department yet.
                    </p>
                  ) : (
                    <>
                      {deptDrilldown.reports.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-[#1B4332]">
                              {r.reportId}
                            </span>
                            <StatusBadge status={r.status} />
                          </div>
                          <p className="mt-1 font-semibold text-[#1F2937]">{r.title}</p>
                          <p className="text-[#6B7280]">{formatDateShort(r.createdAt)}</p>
                        </div>
                      ))}
                      {deptDrilldown.suggestions.map((s) => (
                        <div
                          key={s.id}
                          className="rounded-xl border border-[#E5EAE6] bg-[#FDFBF2] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-[#8F6F12]">
                              {s.suggestionId}
                            </span>
                            <SuggestionStatusBadge status={s.status} />
                          </div>
                          <p className="mt-1 font-semibold text-[#1F2937]">{s.title}</p>
                          <p className="text-[#6B7280]">{formatDateShort(s.createdAt)}</p>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}
