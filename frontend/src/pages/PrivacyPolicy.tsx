import { ShieldCheck } from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';

export function PrivacyPolicy() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="card-elevated p-6 sm:p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F2F7F4] text-[#1B4332]">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-serif text-3xl font-bold text-[#1B4332]">
                Privacy & Confidentiality Policy
              </h1>
              <p className="text-xs text-[#6B7280]">ISKCON VOICE Community Reporting Portal</p>
            </div>
          </div>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[#4B5563]">
            <section>
              <h2 className="text-base font-bold text-[#1F2937]">
                1. Purpose of Information Collection
              </h2>
              <p className="mt-1.5">
                ISKCON VOICE collects account identification (name and email) and report
                details solely to resolve departmental problems, review suggestions, and
                improve community services responsibly.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#1F2937]">
                2. Anonymous Department Reporting
              </h2>
              <p className="mt-1.5">
                When you check <em>&ldquo;Keep my identity hidden from normal department members,&rdquo;</em>{' '}
                your name and contact details are hidden from department-level views and never
                exposed on public endpoints. Portal administrators retain verified submitter
                visibility strictly for accountability, follow-up, and community safety.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#1F2937]">
                3. Private Attachment Security
              </h2>
              <p className="mt-1.5">
                Uploaded supporting documents (JPG, PNG, PDF) are validated by file signature
                and stored inside private non-public storage. Access is granted exclusively
                via short-lived authenticated signed links only to the report owner and
                authorized portal administrators.
              </p>
            </section>

            <section>
              <h2 className="text-base font-bold text-[#1F2937]">
                4. Server-Side Access Enforcement
              </h2>
              <p className="mt-1.5">
                Every protected Express API route verifies JWT authentication and ownership
                before returning data, ensuring community members read only their own reports
                while administrative changes are recorded in an immutable audit log.
              </p>
            </section>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
