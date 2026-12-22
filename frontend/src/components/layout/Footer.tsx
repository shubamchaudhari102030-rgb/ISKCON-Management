import { Link } from 'react-router-dom';
import { Mail, ShieldCheck } from 'lucide-react';
import { usePortalSettings } from '@/hooks/usePortalSettings';

export function Footer() {
  const { settings } = usePortalSettings();

  return (
    <footer className="border-t border-[#E5EAE6] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <img src="/logo.svg" alt="ISKCON VOICE" className="h-8 w-8 rounded-lg" />
              <div>
                <p className="text-sm font-bold tracking-tight text-[#1B4332]">
                  ISKCON VOICE
                </p>
                <p className="text-xs text-[#52796F]">
                  Department Problem & Suggestion Portal
                </p>
              </div>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#6B7280]">
              Dedicated to open communication, accountable seva, and caring support for
              devotees, students, residents, and community administrators.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Portal Navigation
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[#6B7280]">
              <li>
                <Link to="/submit-report" className="transition hover:text-[#1B4332]">
                  Submit a Report
                </Link>
              </li>
              <li>
                <Link to="/my-reports" className="transition hover:text-[#1B4332]">
                  My Reports
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="transition hover:text-[#1B4332]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition hover:text-[#1B4332]">
                  Contact Information
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="transition hover:text-[#1B4332]">
                  Administrator Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              Contact & Confidentiality
            </h3>
            <div className="mt-3 space-y-2 text-sm text-[#6B7280]">
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#52796F]" aria-hidden="true" />
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="hover:text-[#1B4332] hover:underline"
                >
                  {settings.contactEmail}
                </a>
              </p>
              <p className="flex items-start gap-2 text-xs leading-relaxed">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#52796F]" aria-hidden="true" />
                <span>
                  All reports and uploaded attachments are protected with server-side JWT
                  authorization and private encrypted storage.
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-[#E5EAE6] pt-6 text-xs text-[#6B7280] sm:flex-row">
          <p>© {new Date().getFullYear()} ISKCON VOICE. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-[#1B4332]">
              Privacy Policy
            </Link>
            <Link to="/contact" className="hover:text-[#1B4332]">
              Contact Information
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
