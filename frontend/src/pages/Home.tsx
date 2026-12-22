import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  HeartHandshake,
  Lock,
  MessageSquarePlus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PublicLayout } from '@/components/layout/PublicLayout';

const FEATURES = [
  {
    title: 'Easy Reporting',
    description:
      'Submit concerns, maintenance needs, or constructive suggestions to the right temple department in under a minute from desktop or mobile.',
    icon: MessageSquarePlus,
  },
  {
    title: 'Transparent Tracking',
    description:
      'Receive a unique Report ID immediately and follow every update from review and department action through to final resolution.',
    icon: Eye,
  },
  {
    title: 'Better Community',
    description:
      'Empower devotees, students, residents, and administrators to collaborate with care, mutual respect, and clear accountability.',
    icon: HeartHandshake,
  },
] as const;

const STEPS = [
  {
    step: 'Step 1',
    title: 'Submit your report.',
    description:
      'Choose the relevant department, describe your concern or suggestion, set the priority, and optionally attach supporting photos or PDFs.',
  },
  {
    step: 'Step 2',
    title: 'Admin reviews your report.',
    description:
      'Portal administrators review the submission, verify details responsibly, and route or assign it to the appropriate department in-charge.',
  },
  {
    step: 'Step 3',
    title: 'Concerned department takes action.',
    description:
      'The assigned department team addresses the issue or evaluates your suggestion and records official progress updates.',
  },
  {
    step: 'Step 4',
    title: 'Track the resolution.',
    description:
      'View real-time status changes, administrator remarks, and resolution timelines directly in your My Reports dashboard.',
  },
] as const;

export function Home() {
  return (
    <PublicLayout>
      <section className="relative overflow-hidden border-b border-[#E5EAE6] bg-white">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#D4AF37]"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E5EAE6] bg-[#F2F7F4] px-3.5 py-1.5 text-xs font-semibold text-[#1B4332]">
                <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
                ISKCON VOICE · Community Care & Accountability
              </div>

              <h1 className="mt-5 font-serif text-4xl font-bold tracking-tight text-[#1B4332] sm:text-5xl lg:text-6xl">
                Your Voice Matters.
              </h1>

              <p className="mt-4 text-lg font-medium leading-relaxed text-[#3F5E56] sm:text-xl">
                Share your concerns, report departmental problems, and suggest improvements.
                Together, we can create a better community.
              </p>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#6B7280]">
                Have a departmental problem, suggestion, or personal concern? Submit it here.
                Your report will be reviewed by the concerned team.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/submit-report"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#23533F]"
                >
                  Submit a Report
                  <ArrowRight className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                </Link>
                <Link
                  to="/my-reports"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D3E2DD] bg-[#F8FAF8] px-6 py-3.5 text-sm font-semibold text-[#1B4332] transition hover:border-[#52796F] hover:bg-[#E8F1EC]"
                >
                  My Reports
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#6B7280]">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-[#52796F]" aria-hidden="true" />
                  Server-side JWT & role security
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#52796F]" aria-hidden="true" />
                  Submit in under 60 seconds
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#52796F]" aria-hidden="true" />
                  Private attachment storage
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="card-elevated relative overflow-hidden p-6 sm:p-8">
                <div className="flex items-center justify-between border-b border-[#E5EAE6] pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B4332] text-[#D4AF37]">
                      <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#1F2937]">
                        Structured Seva Resolution
                      </p>
                      <p className="text-xs text-[#6B7280]">
                        14 Official Community Departments
                      </p>
                    </div>
                  </div>
                </div>

                <ul className="mt-5 space-y-3.5">
                  {[
                    {
                      title: 'Unique Non-Sequential Tracking ID',
                      detail: 'Instant reference number for every submitted report.',
                    },
                    {
                      title: 'Optional Department Confidentiality',
                      detail: 'Hide your identity from normal department members when needed.',
                    },
                    {
                      title: 'Verified Admin Oversight',
                      detail: 'Every status change and remark is recorded in an immutable audit log.',
                    },
                  ].map((item) => (
                    <li
                      key={item.title}
                      className="flex items-start gap-3 rounded-xl bg-[#F8FAF8] p-3.5"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[#1F2937]">{item.title}</p>
                        <p className="mt-0.5 text-xs text-[#6B7280]">{item.detail}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#52796F]">
            Built for Community Trust
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-[#1B4332] sm:text-4xl">
            Thoughtful, Transparent & Respectful
          </h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="card-elevated flex flex-col justify-between p-6 transition hover:border-[#52796F]/40"
              >
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F2F7F4] text-[#1B4332]">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[#1F2937]">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
                    {feature.description}
                  </p>
                </div>
                <div className="mt-6 h-0.5 w-10 rounded-full bg-[#D4AF37]" aria-hidden="true" />
              </div>
            );
          })}
        </div>
      </section>

      <section
        id="how-it-works"
        className="scroll-mt-20 border-y border-[#E5EAE6] bg-white py-16 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#52796F]">
              Simple 4-Step Process
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-[#1B4332] sm:text-4xl">
              How It Works
            </h2>
            <p className="mt-3 text-sm text-[#6B7280]">
              From submitting a report to resolution, every step is structured for clarity.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((item, idx) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-[#E5EAE6] bg-[#F8FAF8] p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#1B4332] text-xs font-bold text-[#D4AF37]">
                    0{idx + 1}
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#52796F]">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#1F2937]">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6B7280]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className="scroll-mt-20 py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="card-elevated overflow-hidden bg-white p-8 sm:p-10">
            <div className="grid gap-8 md:grid-cols-12 md:items-center">
              <div className="md:col-span-8">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#52796F]">
                  About ISKCON VOICE
                </p>
                <h2 className="mt-2 font-serif text-3xl font-bold text-[#1B4332]">
                  A Safe, Organized Bridge Between Devotees & Management
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-[#6B7280]">
                  ISKCON VOICE serves devotees, students, brahmacaris, residents, and temple
                  administrators by providing a centralized, respectful channel to raise
                  facilities concerns, prasadam or water issues, study program feedback, and
                  constructive suggestions across every community department.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#6B7280]">
                  Every submission is tied to a verified account for responsible stewardship
                  while honoring privacy choices—ensuring urgent matters reach leadership
                  swiftly without getting lost in informal chats.
                </p>
              </div>
              <div className="flex flex-col gap-3 md:col-span-4">
                <Link
                  to="/submit-report"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1B4332] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#23533F]"
                >
                  Submit a Report
                  <ArrowRight className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                </Link>
                <Link
                  to="/privacy"
                  className="inline-flex items-center justify-center rounded-xl border border-[#E5EAE6] px-5 py-3 text-sm font-semibold text-[#1F2937] transition hover:bg-[#F2F7F4]"
                >
                  Read Privacy Standards
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
