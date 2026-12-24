import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Building2,
  ClipboardList,
  History,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { NotificationBell } from '@/components/common/NotificationBell';
import { useAuth } from '@/contexts/AuthContext';
import type { AdminPermissionKey } from '@/types/api';
import { getInitials } from '@/utils/format';

interface SidebarItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end: boolean;
  permission?: AdminPermissionKey;
  superAdminOnly?: boolean;
}

const SIDEBAR_ITEMS: readonly SidebarItem[] = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  {
    to: '/admin/reports',
    label: 'All Reports',
    icon: ClipboardList,
    end: false,
    permission: 'manageReports',
  },
  {
    to: '/admin/suggestions',
    label: 'Suggestions',
    icon: Lightbulb,
    end: false,
    permission: 'manageSuggestions',
  },
  {
    to: '/admin/users',
    label: 'Users',
    icon: Users,
    end: false,
    permission: 'manageUsers',
  },
  {
    to: '/admin/departments',
    label: 'Departments',
    icon: Building2,
    end: false,
    permission: 'manageDepartments',
  },
  {
    to: '/admin/announcements',
    label: 'Announcements',
    icon: Megaphone,
    end: false,
    permission: 'manageAnnouncements',
  },
  {
    to: '/admin/analytics',
    label: 'Analytics',
    icon: BarChart3,
    end: false,
    permission: 'viewAnalytics',
  },
  {
    to: '/admin/activity-logs',
    label: 'Activity Logs',
    icon: History,
    end: false,
    permission: 'viewActivityLogs',
  },
  {
    to: '/admin/admins',
    label: 'Admin Management',
    icon: ShieldCheck,
    end: false,
    superAdminOnly: true,
  },
  {
    to: '/admin/settings',
    label: 'Settings',
    icon: Settings,
    end: false,
    permission: 'manageSettings',
  },
];

export function AdminLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const { user, isSuperAdmin, hasPermission, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    signOut();
    navigate('/admin/login');
  };

  const visibleItems = SIDEBAR_ITEMS.filter((item) => {
    if (item.superAdminOnly) return isSuperAdmin;
    if (item.permission) return isSuperAdmin || hasPermission(item.permission);
    return true;
  });

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src="/logo.svg"
              alt="ISKCON VOICE"
              className="h-9 w-9 rounded-xl border border-[#D4AF37]/40"
            />
            <div>
              <p className="text-sm font-bold tracking-tight text-white">ISKCON VOICE</p>
              <p className="text-[11px] font-medium text-[#D4AF37]">
                {isSuperAdmin ? 'Super Admin Console' : 'Admin Console'}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 px-3 py-4" aria-label="Admin sidebar">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-white/15 text-white shadow-xs ring-1 ring-[#D4AF37]/35'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/10 px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#D4AF37] text-xs font-bold text-[#1B4332]">
            {getInitials(user?.fullName)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {user?.fullName || 'Administrator'}
            </p>
            <p className="truncate text-[10px] font-medium uppercase tracking-wide text-[#D4AF37]">
              {isSuperAdmin ? 'Super Admin' : 'Admin'}
            </p>
          </div>
        </div>

        <Link
          to="/"
          className="mb-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Return to Community Portal
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-200 transition hover:bg-red-500/20 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF8]">
      <div className="flex flex-1">
        <aside className="hidden w-64 shrink-0 bg-[#1B4332] lg:block">
          <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
        </aside>

        {sidebarOpen ? (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/50 backdrop-blur-xs"
              onClick={() => setSidebarOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 w-72 max-w-[85vw] bg-[#1B4332] shadow-2xl">
              {navContent}
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[#E5EAE6] bg-white/95 px-4 py-4 backdrop-blur-md sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open admin sidebar"
                  className="rounded-lg border border-[#E5EAE6] p-2 text-[#1B4332] hover:bg-[#F2F7F4] lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-[#1F2937] sm:text-xl">
                    {title}
                  </h1>
                  {subtitle ? (
                    <p className="text-xs text-[#6B7280] sm:text-sm">{subtitle}</p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {actions}
                <NotificationBell />
              </div>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
