import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Copy,
  EyeOff,
  Lightbulb,
  Loader2,
  Send,
  Shield,
} from 'lucide-react';
import { toast } from 'sonner';
import { ErrorState } from '@/components/common/ErrorState';
import { ReportAttachmentDropzone } from '@/components/forms/ReportAttachmentDropzone';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { useDepartments } from '@/hooks/useDepartments';
import { usePortalSettings } from '@/hooks/usePortalSettings';
import { submitReport } from '@/services/reportService';
import { submitSuggestion } from '@/services/suggestionService';
import type { Report, Suggestion } from '@/types/api';
import {
  PRIORITY_STYLES,
  REPORT_PRIORITIES,
  REPORT_TYPES,
} from '@/utils/constants';
import { formatAppError } from '@/utils/errors';
import {
  submitReportSchema,
  submitSuggestionSchema,
  type SubmitReportFormValues,
  type SubmitSuggestionFormValues,
} from '@/utils/validation';

export function SubmitReport() {
  const {
    departments,
    isLoading: deptLoading,
    error: deptError,
    reload: reloadDepts,
  } = useDepartments({ activeOnly: true });
  const { settings } = usePortalSettings();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialMode =
    searchParams.get('type') === 'Suggestion' ? 'suggestion' : 'report';
  const [mode, setMode] = useState<'report' | 'suggestion'>(initialMode);

  useEffect(() => {
    setMode(searchParams.get('type') === 'Suggestion' ? 'suggestion' : 'report');
  }, [searchParams]);

  const [attachments, setAttachments] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<Report | null>(null);
  const [submittedSuggestion, setSubmittedSuggestion] = useState<Suggestion | null>(
    null
  );
  const [attachmentWarnings, setAttachmentWarnings] = useState<string[]>([]);
  const submitLockRef = useRef(false);

  const reportForm = useForm<SubmitReportFormValues>({
    resolver: zodResolver(submitReportSchema),
    defaultValues: {
      departmentId: '',
      reportType: 'Department Problem',
      title: '',
      description: '',
      priority: 'Medium',
      anonymous: false,
    },
  });

  const suggestionForm = useForm<SubmitSuggestionFormValues>({
    resolver: zodResolver(submitSuggestionSchema),
    defaultValues: {
      departmentId: '',
      title: '',
      description: '',
      anonymous: false,
    },
  });

  const selectedPriority = reportForm.watch('priority');
  const descriptionValue = reportForm.watch('description') ?? '';
  const isReportAnonymous = reportForm.watch('anonymous');
  const sugDescriptionValue = suggestionForm.watch('description') ?? '';
  const isSugAnonymous = suggestionForm.watch('anonymous');

  const switchMode = (nextMode: 'report' | 'suggestion') => {
    setMode(nextMode);
    if (nextMode === 'suggestion') {
      setSearchParams({ type: 'Suggestion' }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const onSubmitReport = async (values: SubmitReportFormValues) => {
    if (submitLockRef.current || submitting) return;
    submitLockRef.current = true;
    setSubmitting(true);

    try {
      const result = await submitReport({
        departmentId: values.departmentId,
        reportType: values.reportType,
        title: values.title,
        description: values.description,
        priority: values.priority,
        anonymous: values.anonymous,
        attachments,
      });

      setSubmittedReport(result.report);
      setSubmittedSuggestion(null);
      setAttachmentWarnings(result.attachmentWarnings);
      setAttachments([]);
      reportForm.reset();
      toast.success('Your report has been submitted successfully.');

      for (const warning of result.attachmentWarnings) {
        toast.warning(warning);
      }
    } catch (err) {
      toast.error(formatAppError(err, 'Unable to submit your report.'));
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const onSubmitSuggestion = async (values: SubmitSuggestionFormValues) => {
    if (submitLockRef.current || submitting) return;
    submitLockRef.current = true;
    setSubmitting(true);

    try {
      const created = await submitSuggestion(values);
      setSubmittedSuggestion(created);
      setSubmittedReport(null);
      suggestionForm.reset();
      toast.success('Your suggestion has been submitted successfully.');
    } catch (err) {
      toast.error(formatAppError(err, 'Unable to submit your suggestion.'));
    } finally {
      setSubmitting(false);
      submitLockRef.current = false;
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Tracking ID copied to clipboard.');
    } catch {
      toast.info(`Tracking ID: ${code}`);
    }
  };

  const problemReportTypes = REPORT_TYPES.filter((t) => t !== 'Suggestion');

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        {submittedReport ? (
          <div className="card-elevated p-6 text-center sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F0FDF4] text-[#16A34A]">
              <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-serif text-3xl font-bold text-[#1B4332]">
              Your report has been submitted successfully.
            </h1>
            <p className="mt-2 text-sm text-[#6B7280]">
              Please keep your unique Report ID below for tracking updates and resolution progress.
            </p>

            <div className="mx-auto mt-6 flex max-w-sm items-center justify-between gap-3 rounded-xl border border-[#D3E2DD] bg-[#F2F7F4] px-4 py-3">
              <div className="text-left">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#52796F]">
                  Unique Report ID
                </p>
                <p className="font-mono text-lg font-bold tracking-wider text-[#1B4332]">
                  {submittedReport.reportId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyCode(submittedReport.reportId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D3E2DD] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B4332] transition hover:bg-[#E8F1EC]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </button>
            </div>

            {attachmentWarnings.length > 0 ? (
              <div className="mx-auto mt-5 max-w-md rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-left text-xs text-amber-900">
                <p className="font-semibold">Some attachments could not be saved:</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {attachmentWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => navigate(`/reports/${submittedReport.id}`)}
                className="rounded-xl bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#23533F]"
              >
                View My Report
              </button>
              <Link
                to="/my-reports"
                className="rounded-xl border border-[#E5EAE6] bg-white px-6 py-3 text-sm font-semibold text-[#1F2937] transition hover:bg-[#F2F7F4]"
              >
                Go to My Reports
              </Link>
              <button
                type="button"
                onClick={() => {
                  setSubmittedReport(null);
                  setAttachmentWarnings([]);
                }}
                className="rounded-xl px-4 py-3 text-sm font-semibold text-[#52796F] hover:text-[#1B4332]"
              >
                Submit Another
              </button>
            </div>
          </div>
        ) : submittedSuggestion ? (
          <div className="card-elevated p-6 text-center sm:p-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FAF3DC] text-[#B89322]">
              <Lightbulb className="h-9 w-9" aria-hidden="true" />
            </div>
            <h1 className="mt-5 font-serif text-3xl font-bold text-[#1B4332]">
              Your suggestion has been submitted successfully.
            </h1>
            <p className="mt-2 text-sm text-[#6B7280]">
              Thank you for contributing constructively to temple & community seva.
            </p>

            <div className="mx-auto mt-6 flex max-w-sm items-center justify-between gap-3 rounded-xl border border-[#E9D796] bg-[#FDFBF2] px-4 py-3">
              <div className="text-left">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8F6F12]">
                  Suggestion ID
                </p>
                <p className="font-mono text-lg font-bold tracking-wider text-[#1B4332]">
                  {submittedSuggestion.suggestionId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyCode(submittedSuggestion.suggestionId)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E9D796] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B4332] transition hover:bg-[#FAF3DC]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </button>
            </div>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/my-reports?tab=suggestions"
                className="rounded-xl bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#23533F]"
              >
                View My Suggestions
              </Link>
              <button
                type="button"
                onClick={() => setSubmittedSuggestion(null)}
                className="rounded-xl border border-[#E5EAE6] bg-white px-6 py-3 text-sm font-semibold text-[#1F2937] transition hover:bg-[#F2F7F4]"
              >
                Submit Another
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#52796F]">
                  Community Submission Portal
                </p>
                <h1 className="mt-1 font-serif text-3xl font-bold text-[#1B4332]">
                  {mode === 'suggestion'
                    ? 'Submit a Community Suggestion'
                    : 'Submit a Department Report'}
                </h1>
                <p className="mt-1.5 text-sm text-[#6B7280]">
                  {mode === 'suggestion'
                    ? 'Propose ideas to improve temple services, cleanliness, or devotee care.'
                    : 'Report a departmental problem, maintenance need, or personal concern securely.'}
                </p>
              </div>

              <div className="inline-flex rounded-xl border border-[#E5EAE6] bg-white p-1">
                <button
                  type="button"
                  onClick={() => switchMode('report')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    mode === 'report'
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#6B7280] hover:text-[#1F2937]'
                  }`}
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  Problem / Report
                </button>
                <button
                  type="button"
                  onClick={() => switchMode('suggestion')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    mode === 'suggestion'
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#6B7280] hover:text-[#1F2937]'
                  }`}
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  Suggestion
                </button>
              </div>
            </div>

            {deptError ? (
              <ErrorState
                title="Unable to load departments"
                message={deptError}
                onRetry={() => void reloadDepts()}
              />
            ) : mode === 'suggestion' ? (
              <form
                onSubmit={suggestionForm.handleSubmit(onSubmitSuggestion)}
                className="card-elevated space-y-6 p-6 sm:p-8"
                noValidate
              >
                <div>
                  <label
                    htmlFor="sugDepartmentId"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#1F2937]"
                  >
                    Department <span className="text-[#DC2626]">*</span>
                  </label>
                  <select
                    id="sugDepartmentId"
                    disabled={deptLoading || submitting}
                    {...suggestionForm.register('departmentId')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none disabled:opacity-60"
                  >
                    <option value="">
                      {deptLoading ? 'Loading departments...' : 'Select a department'}
                    </option>
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name}
                      </option>
                    ))}
                  </select>
                  {suggestionForm.formState.errors.departmentId ? (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {suggestionForm.formState.errors.departmentId.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor="sugTitle"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#1F2937]"
                  >
                    Suggestion Title <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="sugTitle"
                    type="text"
                    disabled={submitting}
                    placeholder="Concise title for your improvement idea..."
                    {...suggestionForm.register('title')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                  {suggestionForm.formState.errors.title ? (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {suggestionForm.formState.errors.title.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="sugDescription"
                      className="text-xs font-semibold uppercase tracking-wide text-[#1F2937]"
                    >
                      Detailed Suggestion <span className="text-[#DC2626]">*</span>
                    </label>
                    <span className="text-[11px] text-[#6B7280]">
                      {sugDescriptionValue.length} / 5000
                    </span>
                  </div>
                  <textarea
                    id="sugDescription"
                    rows={6}
                    disabled={submitting}
                    placeholder="Explain how this idea helps devotees, residents, or departmental seva..."
                    {...suggestionForm.register('description')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3.5 text-sm leading-relaxed text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                  {suggestionForm.formState.errors.description ? (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {suggestionForm.formState.errors.description.message}
                    </p>
                  ) : null}
                </div>

                {settings.allowAnonymousReporting ? (
                  <div
                    className={`rounded-xl border p-4 transition ${
                      isSugAnonymous
                        ? 'border-[#52796F] bg-[#F2F7F4]'
                        : 'border-[#E5EAE6] bg-[#F8FAF8]'
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        disabled={submitting}
                        {...suggestionForm.register('anonymous')}
                        className="mt-0.5 h-4 w-4 rounded border-[#D3E2DD] text-[#1B4332]"
                      />
                      <div>
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-[#1F2937]">
                          <EyeOff className="h-4 w-4 text-[#52796F]" aria-hidden="true" />
                          Keep my identity hidden from normal department members.
                        </span>
                        <p className="mt-1 text-xs text-[#6B7280]">
                          Portal administrators can still view submitter details responsibly.
                        </p>
                      </div>
                    </label>
                  </div>
                ) : null}

                <div className="flex flex-col items-stretch justify-between gap-4 border-t border-[#E5EAE6] pt-5 sm:flex-row sm:items-center">
                  <p className="flex items-center gap-1.5 text-xs text-[#6B7280]">
                    <Shield className="h-4 w-4 shrink-0 text-[#52796F]" aria-hidden="true" />
                    Tracked under your My Suggestions history.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting || deptLoading || departments.length === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#23533F] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Lightbulb className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                        Submit Suggestion
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              <form
                onSubmit={reportForm.handleSubmit(onSubmitReport)}
                className="card-elevated space-y-6 p-6 sm:p-8"
                noValidate
              >
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="departmentId"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#1F2937]"
                    >
                      Department <span className="text-[#DC2626]">*</span>
                    </label>
                    <select
                      id="departmentId"
                      disabled={deptLoading || submitting}
                      {...reportForm.register('departmentId')}
                      className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none disabled:opacity-60"
                    >
                      <option value="">
                        {deptLoading ? 'Loading departments...' : 'Select a department'}
                      </option>
                      {departments.map((dept) => (
                        <option key={dept.id} value={dept.id}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                    {reportForm.formState.errors.departmentId ? (
                      <p className="mt-1 text-xs text-[#DC2626]">
                        {reportForm.formState.errors.departmentId.message}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="reportType"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#1F2937]"
                    >
                      Report Type <span className="text-[#DC2626]">*</span>
                    </label>
                    <select
                      id="reportType"
                      disabled={submitting}
                      {...reportForm.register('reportType')}
                      className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                    >
                      {problemReportTypes.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                    </select>
                    {reportForm.formState.errors.reportType ? (
                      <p className="mt-1 text-xs text-[#DC2626]">
                        {reportForm.formState.errors.reportType.message}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="title"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#1F2937]"
                  >
                    Report Title <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    id="title"
                    type="text"
                    disabled={submitting}
                    placeholder="Short summary of the problem or maintenance issue..."
                    {...reportForm.register('title')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                  {reportForm.formState.errors.title ? (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {reportForm.formState.errors.title.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="description"
                      className="text-xs font-semibold uppercase tracking-wide text-[#1F2937]"
                    >
                      Description <span className="text-[#DC2626]">*</span>
                    </label>
                    <span className="text-[11px] text-[#6B7280]">
                      {descriptionValue.length} / 5000
                    </span>
                  </div>
                  <textarea
                    id="description"
                    rows={6}
                    disabled={submitting}
                    placeholder="Please describe your problem or concern in detail..."
                    {...reportForm.register('description')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3.5 text-sm leading-relaxed text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                  {reportForm.formState.errors.description ? (
                    <p className="mt-1 text-xs text-[#DC2626]">
                      {reportForm.formState.errors.description.message}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-[#6B7280]">
                      Include location, time, or helpful context so the team can act swiftly.
                    </p>
                  )}
                </div>

                <div>
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#1F2937]">
                    Priority <span className="text-[#DC2626]">*</span>
                  </span>
                  <div className="grid gap-3 sm:grid-cols-4">
                    {REPORT_PRIORITIES.map((priorityOption) => {
                      const active = selectedPriority === priorityOption;
                      const style = PRIORITY_STYLES[priorityOption];
                      return (
                        <button
                          key={priorityOption}
                          type="button"
                          disabled={submitting}
                          onClick={() =>
                            reportForm.setValue('priority', priorityOption, {
                              shouldValidate: true,
                            })
                          }
                          className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                            active
                              ? `${style.ring} bg-white ring-2 ring-[#1B4332]/15`
                              : 'border-[#E5EAE6] bg-[#F8FAF8] hover:bg-white'
                          }`}
                        >
                          <span
                            className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-semibold ${style.badge}`}
                          >
                            {priorityOption}
                          </span>
                          <span className="mt-1.5 text-[11px] leading-snug text-[#6B7280]">
                            {style.helper}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {settings.allowAnonymousReporting ? (
                  <div
                    className={`rounded-xl border p-4 transition ${
                      isReportAnonymous
                        ? 'border-[#52796F] bg-[#F2F7F4]'
                        : 'border-[#E5EAE6] bg-[#F8FAF8]'
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        disabled={submitting}
                        {...reportForm.register('anonymous')}
                        className="mt-0.5 h-4 w-4 rounded border-[#D3E2DD] text-[#1B4332] focus:ring-[#1B4332]"
                      />
                      <div>
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-[#1F2937]">
                          <EyeOff className="h-4 w-4 text-[#52796F]" aria-hidden="true" />
                          Keep my identity hidden from normal department members.
                        </span>
                        <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                          Your name will be hidden in department-level views. Portal
                          administrators can still view submitter details responsibly to verify
                          and follow up on reports.
                        </p>
                      </div>
                    </label>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-3 text-xs text-[#6B7280]">
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#52796F]" />
                    Anonymous department hiding is currently disabled by portal administrators.
                  </div>
                )}

                <div>
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-[#1F2937]">
                    Supporting Attachments (Optional)
                  </span>
                  <ReportAttachmentDropzone
                    files={attachments}
                    onChange={setAttachments}
                    disabled={submitting}
                  />
                </div>

                <div className="flex flex-col items-stretch justify-between gap-4 border-t border-[#E5EAE6] pt-5 sm:flex-row sm:items-center">
                  <p className="flex items-center gap-1.5 text-xs text-[#6B7280]">
                    <Shield className="h-4 w-4 shrink-0 text-[#52796F]" aria-hidden="true" />
                    Connected securely to your authenticated account.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting || deptLoading || departments.length === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#23533F] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting Report...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                        Submit Report
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
