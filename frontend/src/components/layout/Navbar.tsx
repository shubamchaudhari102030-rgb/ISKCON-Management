import { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  FilePlus2,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  User as UserIcon,
  X,
} from 'lucide-react';
import { NotificationBell } from '@/components/common/NotificationBell';
import { useAuth } from '@/contexts/AuthContext';
import { getInitials } from '@/utils/format';

export function Navbar() {
  const { user, isAdmin, isSuperAdmin, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleAnchorClick = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      setTimeout(() => {
        const el = document.querySelector(hash);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return;
    }
    const el = document.querySelector(hash);
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSignOut = () => {
    setMenuOpen(false);
    setMobileOpen(false);
    signOut();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-[#E8F1EC] text-[#1B4332]'
        : 'text-[#4B5563] hover:bg-[#F2F7F4] hover:text-[#1B4332]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5EAE6] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2.5 focus-visible:rounded-lg"
          onClick={() => setMobileOpen(false)}
        >
          <img
            src="/logo.svg"
            alt="ISKCON VOICE"
            className="h-9 w-9 shrink-0 rounded-xl shadow-xs"
          />
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-[#1B4332]">
              ISKCON VOICE
            </span>
            <span className="hidden text-[11px] font-medium text-[#52796F] sm:block">
              Community Reporting Portal
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <button
            type="button"
            onClick={() => handleAnchorClick('#how-it-works')}
            className="rounded-lg px-3 py-2 text-sm font-medium text-[#4B5563] transition hover:bg-[#F2F7F4] hover:text-[#1B4332]"
          >
            How It Works
          </button>
          <button
            type="button"
            onClick={() => handleAnchorClick('#about')}
            className="rounded-lg px-3 py-2 text-sm font-medium text-[#4B5563] transition hover:bg-[#F2F7F4] hover:text-[#1B4332]"
          >
            About
          </button>

          {user ? (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/submit-report" className={navLinkClass}>
                Submit Report
              </NavLink>
              <NavLink to="/my-reports" className={navLinkClass}>
                My Reports
              </NavLink>
              {isAdmin ? (
                <NavLink
                  to="/admin"
                  className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#FDFBF2] px-3 py-1.5 text-sm font-semibold text-[#1B4332] transition hover:bg-[#FAF3DC]"
                >
                  <LayoutDashboard className="h-4 w-4 text-[#B89322]" aria-hidden="true" />
                  Admin
                </NavLink>
              ) : null}
            </>
          ) : null}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {user ? (
            <>
              <NotificationBell />
              <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3 py-1.5 text-sm font-medium text-[#1F2937] transition hover:border-[#52796F]/40 hover:bg-white"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#1B4332] text-xs font-semibold text-white">
                  {getInitials(user.fullName || user.email)}
                </span>
                <span className="max-w-[130px] truncate">{user.fullName || 'My Profile'}</span>
                <ChevronDown className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
              </button>

              {menuOpen ? (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div
                    role="menu"
                    className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-[#E5EAE6] bg-white py-1.5 shadow-lg"
                  >
                    <div className="border-b border-[#E5EAE6] px-4 py-2.5">
                      <p className="truncate text-sm font-semibold text-[#1F2937]">
                        {user.fullName}
                      </p>
                      <p className="truncate text-xs text-[#6B7280]">{user.email}</p>
                      <span className="mt-1 inline-block rounded-full bg-[#E8F1EC] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#1B4332]">
                        {isSuperAdmin
                          ? 'Super Admin'
                          : isAdmin
                            ? 'Administrator'
                            : 'Member'}
                      </span>
                    </div>

                    <Link
                      to="/profile"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#1F2937] hover:bg-[#F2F7F4]"
                    >
                      <UserIcon className="h-4 w-4 text-[#52796F]" />
                      Profile & Account
                    </Link>

                    <Link
                      to="/my-reports"
                      role="menuitem"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-[#1F2937] hover:bg-[#F2F7F4]"
                    >
                      <FolderKanban className="h-4 w-4 text-[#52796F]" />
                      My Reports
                    </Link>

                    {isAdmin ? (
                      <Link
                        to="/admin"
                        role="menuitem"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-[#1B4332] hover:bg-[#F2F7F4]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#B89322]" />
                        Admin Dashboard
                      </Link>
                    ) : null}

                    <div className="my-1 border-t border-[#E5EAE6]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-sm text-[#DC2626] hover:bg-[#FEF2F2]"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </>
              ) : null}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#1B4332] transition hover:bg-[#F2F7F4]"
              >
                Login
              </Link>
              <Link
                to="/submit-report"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B4332] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-[#23533F]"
              >
                <FilePlus2 className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
                Submit Report
              </Link>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {user ? <NotificationBell /> : null}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex items-center justify-center rounded-lg border border-[#E5EAE6] p-2 text-[#1B4332] transition hover:bg-[#F2F7F4]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="border-t border-[#E5EAE6] bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col space-y-1">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              Home
            </NavLink>
            <button
              type="button"
              onClick={() => handleAnchorClick('#how-it-works')}
              className="rounded-lg px-3 py-2 text-left text-sm font-medium text-[#4B5563] hover:bg-[#F2F7F4] hover:text-[#1B4332]"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => handleAnchorClick('#about')}
              className="rounded-lg px-3 py-2 text-left text-sm font-medium text-[#4B5563] hover:bg-[#F2F7F4] hover:text-[#1B4332]"
            >
              About
            </button>

            {user ? (
              <>
                <NavLink
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  Dashboard
                </NavLink>
                <NavLink
                  to="/submit-report"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  Submit Report
                </NavLink>
                <NavLink
                  to="/my-reports"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  My Reports
                </NavLink>
                <NavLink
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  Profile ({user.fullName || 'Member'})
                </NavLink>
                {isAdmin ? (
                  <NavLink
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-[#FDFBF2] px-3 py-2 text-sm font-semibold text-[#1B4332]"
                  >
                    Admin Dashboard
                  </NavLink>
                ) : null}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="mt-2 flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <div className="mt-3 flex flex-col gap-2 border-t border-[#E5EAE6] pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-[#E5EAE6] px-4 py-2.5 text-center text-sm font-semibold text-[#1B4332]"
                >
                  Login / Register
                </Link>
                <Link
                  to="/submit-report"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#1B4332] px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Submit a Report
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
