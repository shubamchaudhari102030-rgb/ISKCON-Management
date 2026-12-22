import type { ReactNode } from 'react';
import { Megaphone } from 'lucide-react';
import { usePortalSettings } from '@/hooks/usePortalSettings';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

export function PublicLayout({ children }: { children: ReactNode }) {
  const { settings } = usePortalSettings();

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF8]">
      <Navbar />
      {settings.communityNotice ? (
        <div className="border-b border-[#E5EAE6] bg-[#F2F7F4] px-4 py-2.5 text-center text-xs font-medium text-[#1B4332]">
          <span className="inline-flex items-center gap-1.5">
            <Megaphone className="h-3.5 w-3.5 text-[#D4AF37]" aria-hidden="true" />
            {settings.communityNotice}
          </span>
        </div>
      ) : null}
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
