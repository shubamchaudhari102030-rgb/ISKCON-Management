import { Clock, Mail, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { usePortalSettings } from '@/hooks/usePortalSettings';

export function Contact() {
  const { settings } = usePortalSettings();

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="card-elevated p-6 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#52796F]">
            Community Support
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#1B4332]">
            Contact Information
          </h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            For urgent portal assistance, account inquiries, or temple administrative
            coordination, please reach out using the channels below.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-5">
              <Mail className="h-5 w-5 text-[#1B4332]" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-bold text-[#1F2937]">Support Email</h2>
              <a
                href={`mailto:${settings.contactEmail}`}
                className="mt-1 block text-sm font-medium text-[#52796F] hover:text-[#1B4332] hover:underline"
              >
                {settings.contactEmail}
              </a>
            </div>

            <div className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-5">
              <Clock className="h-5 w-5 text-[#1B4332]" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-bold text-[#1F2937]">Review Hours</h2>
              <p className="mt-1 text-sm text-[#6B7280]">{settings.officeHours}</p>
            </div>

            {settings.contactPhone ? (
              <div className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-5">
                <Phone className="h-5 w-5 text-[#1B4332]" aria-hidden="true" />
                <h2 className="mt-3 text-sm font-bold text-[#1F2937]">Helpdesk Phone</h2>
                <p className="mt-1 text-sm text-[#6B7280]">{settings.contactPhone}</p>
              </div>
            ) : null}

            <div className="rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] p-5">
              <MessageCircle className="h-5 w-5 text-[#1B4332]" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-bold text-[#1F2937]">Direct Reporting</h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                Departmental issues are tracked fastest through the official portal form.
              </p>
              <Link
                to="/submit-report"
                className="mt-2 inline-block text-xs font-semibold text-[#1B4332] hover:underline"
              >
                Submit a Report →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
