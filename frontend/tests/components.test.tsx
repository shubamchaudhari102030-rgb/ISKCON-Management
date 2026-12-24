import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AdminLogin } from '@/pages/AdminLogin';
import { Home } from '@/pages/Home';
import { Login } from '@/pages/Login';
import { SubmitReport } from '@/pages/SubmitReport';
import { AdminRoute } from '@/routes/AdminRoute';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { SuperAdminRoute } from '@/routes/SuperAdminRoute';
import type { AdminPermissionKey, UserRole } from '@/types/api';

const OFFICIAL_14 = [
  'Internal Management Seva (IMS)',
  'Kitchen Management',
  'Cleanliness Management',
  'Deity Seva Management',
  'Water Management',
  'Accounts & Morning Programme',
  'EM & Arjuna Management',
  'Sadhana Card Management',
  'Board Management',
  'Health Management',
  'Vehicle Management',
  'Maintenance Management',
  'Guest Management',
  'Event Management',
];

vi.mock('@/hooks/useDepartments', () => ({
  useDepartments: () => ({
    departments: OFFICIAL_14.map((name, idx) => ({
      id: `507f1f77bcf86cd7994390${String(idx + 10).padStart(2, '0')}`,
      name,
      description: '',
      inCharge: null,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })),
    isLoading: false,
    error: null,
    reload: vi.fn(),
  }),
}));

const mockAuthValue = {
  user: null as {
    id: string;
    fullName: string;
    email: string;
    authProvider: 'local' | 'google';
    role: UserRole;
    permissions?: Record<AdminPermissionKey, boolean>;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
  } | null,
  isLoading: false,
  isAdmin: false,
  isSuperAdmin: false,
  hasPermission: (perm: AdminPermissionKey) => {
    if (!mockAuthValue.user) return false;
    if (mockAuthValue.user.role === 'super_admin') return true;
    return Boolean(mockAuthValue.user.permissions?.[perm]);
  },
  authError: null,
  googleEnabled: true,
  passwordResetEnabled: true,
  signInWithEmail: vi.fn(),
  signInAsAdmin: vi.fn(),
  signUpWithEmail: vi.fn(),
  signInWithGoogle: vi.fn(),
  completeOAuthToken: vi.fn(),
  requestPasswordReset: vi.fn(),
  resetPasswordWithToken: vi.fn(),
  updateProfileName: vi.fn(),
  updatePassword: vi.fn(),
  signOut: vi.fn(),
  refreshProfile: vi.fn(),
};

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthValue,
}));

vi.mock('@/services/notificationService', () => ({
  fetchMyNotifications: vi.fn().mockResolvedValue({ notifications: [], unreadCount: 0 }),
  markNotificationAsRead: vi.fn(),
  markAllNotificationsAsRead: vi.fn(),
}));

describe('Frontend UI Copy, RBAC & Route Guard Tests', () => {
  it('renders Home page with exact required headings, CTAs, features, and steps', () => {
    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    );

    expect(screen.getByText('Your Voice Matters.')).toBeInTheDocument();
    expect(
      screen.getByText(/Share your concerns, report departmental problems/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Easy Reporting')).toBeInTheDocument();
    expect(screen.getByText('Transparent Tracking')).toBeInTheDocument();
    expect(screen.getByText('Better Community')).toBeInTheDocument();
    expect(screen.getByText('Submit your report.')).toBeInTheDocument();
    expect(screen.getByText('Admin reviews your report.')).toBeInTheDocument();
    expect(screen.getByText('Concerned department takes action.')).toBeInTheDocument();
    expect(screen.getByText('Track the resolution.')).toBeInTheDocument();
  });

  it('renders Login page with Google OAuth, Create Account, Forgot Password, Admin Login, and no role selection', () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );

    expect(screen.getByText('Continue with Google')).toBeInTheDocument();
    expect(screen.getByText('Create Account')).toBeInTheDocument();
    expect(screen.getByText('Forgot Password?')).toBeInTheDocument();
    expect(screen.getByText(/Admin Login/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();
  });

  it('renders separate AdminLogin page without registration option', () => {
    render(
      <MemoryRouter>
        <AdminLogin />
      </MemoryRouter>
    );

    expect(screen.getByText('Administrator Sign In')).toBeInTheDocument();
    expect(screen.queryByText('Register')).not.toBeInTheDocument();
  });

  it('redirects unauthenticated users away from ProtectedRoute to /login', () => {
    mockAuthValue.user = null;
    mockAuthValue.isAdmin = false;
    mockAuthValue.isSuperAdmin = false;

    render(
      <MemoryRouter initialEntries={['/submit-report']}>
        <Routes>
          <Route
            path="/submit-report"
            element={
              <ProtectedRoute>
                <div>Protected Form</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login Screen</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    expect(screen.queryByText('Protected Form')).not.toBeInTheDocument();
  });

  it('blocks normal users from AdminRoute and restricts Admins missing specific permissions', () => {
    mockAuthValue.user = {
      id: '507f1f77bcf86cd799439011',
      fullName: 'Normal Devotee',
      email: 'devotee@iskcon.org',
      authProvider: 'local',
      role: 'user',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockAuthValue.isAdmin = false;
    mockAuthValue.isSuperAdmin = false;

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <div>Secret Admin Panel</div>
              </AdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Administrator Access Required')).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin Panel')).not.toBeInTheDocument();
    unmount();

    // Admin lacking manageDepartments cannot access ManageDepartments
    mockAuthValue.user = {
      ...mockAuthValue.user,
      role: 'admin',
      permissions: {
        manageReports: true,
        manageSuggestions: true,
        manageDepartments: false,
        manageUsers: true,
        manageAnnouncements: true,
        viewAnalytics: true,
        viewActivityLogs: false,
        manageSettings: false,
      },
    };
    mockAuthValue.isAdmin = true;
    mockAuthValue.isSuperAdmin = false;

    render(
      <MemoryRouter initialEntries={['/admin/departments']}>
        <Routes>
          <Route
            path="/admin/departments"
            element={
              <AdminRoute requiredPermission="manageDepartments">
                <div>Secret Departments</div>
              </AdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Permission Restricted')).toBeInTheDocument();
    expect(screen.queryByText('Secret Departments')).not.toBeInTheDocument();
  });

  it('enforces SuperAdminRoute strictly for super_admin role and renders full sidebar for Super Admin', () => {
    mockAuthValue.user = {
      id: '507f1f77bcf86cd799439012',
      fullName: 'Regular Admin',
      email: 'admin@iskcon.org',
      authProvider: 'local',
      role: 'admin',
      permissions: {
        manageReports: true,
        manageSuggestions: true,
        manageDepartments: true,
        manageUsers: true,
        manageAnnouncements: true,
        viewAnalytics: true,
        viewActivityLogs: false,
        manageSettings: false,
      },
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockAuthValue.isAdmin = true;
    mockAuthValue.isSuperAdmin = false;

    const { unmount } = render(
      <MemoryRouter initialEntries={['/admin/admins']}>
        <Routes>
          <Route
            path="/admin/admins"
            element={
              <SuperAdminRoute>
                <div>Super Admin Panel</div>
              </SuperAdminRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Super Admin Access Required')).toBeInTheDocument();
    expect(screen.queryByText('Super Admin Panel')).not.toBeInTheDocument();
    unmount();

    // Super Admin sees all 10 Admin sidebar links + Logout = 11 controls
    mockAuthValue.user.role = 'super_admin';
    mockAuthValue.isSuperAdmin = true;

    render(
      <MemoryRouter>
        <AdminLayout title="Overview">
          <div>Body</div>
        </AdminLayout>
      </MemoryRouter>
    );

    expect(screen.getByText('Super Admin Console')).toBeInTheDocument();
    expect(screen.getByText('Admin Management')).toBeInTheDocument();
    expect(screen.getByText('Suggestions')).toBeInTheDocument();
    expect(screen.getByText('Announcements')).toBeInTheDocument();
    expect(screen.getByText('Activity Logs')).toBeInTheDocument();
  });

  it('renders all 14 official departments in Submit Report dropdown', () => {
    mockAuthValue.user = {
      id: '507f1f77bcf86cd799439011',
      fullName: 'Normal Devotee',
      email: 'devotee@iskcon.org',
      authProvider: 'local',
      role: 'user',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockAuthValue.isAdmin = false;
    mockAuthValue.isSuperAdmin = false;

    render(
      <MemoryRouter>
        <SubmitReport />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Report Title/i)).toBeInTheDocument();
    expect(screen.getByText('Low')).toBeInTheDocument();
    expect(screen.getByText('Medium')).toBeInTheDocument();
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.getByText('Urgent')).toBeInTheDocument();

    const select = screen.getByLabelText(/^Department/i, {
      selector: 'select',
    }) as HTMLSelectElement;
    const optionLabels = Array.from(select.options)
      .map((o) => o.text)
      .filter((t) => t !== 'Select a department');

    expect(optionLabels).toEqual(OFFICIAL_14);
  });
});
