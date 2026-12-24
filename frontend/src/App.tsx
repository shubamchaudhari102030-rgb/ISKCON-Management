import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { PageLoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { AuthProvider } from '@/contexts/AuthContext';
import { AdminRoute } from '@/routes/AdminRoute';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { SuperAdminRoute } from '@/routes/SuperAdminRoute';

const Home = lazy(() => import('@/pages/Home').then((m) => ({ default: m.Home })));
const Login = lazy(() => import('@/pages/Login').then((m) => ({ default: m.Login })));
const AdminLogin = lazy(() =>
  import('@/pages/AdminLogin').then((m) => ({ default: m.AdminLogin }))
);
const ForgotPassword = lazy(() =>
  import('@/pages/ForgotPassword').then((m) => ({ default: m.ForgotPassword }))
);
const ResetPassword = lazy(() =>
  import('@/pages/ResetPassword').then((m) => ({ default: m.ResetPassword }))
);
const AuthCallback = lazy(() =>
  import('@/pages/AuthCallback').then((m) => ({ default: m.AuthCallback }))
);
const UserDashboard = lazy(() =>
  import('@/pages/UserDashboard').then((m) => ({ default: m.UserDashboard }))
);
const SubmitReport = lazy(() =>
  import('@/pages/SubmitReport').then((m) => ({ default: m.SubmitReport }))
);
const MyReports = lazy(() =>
  import('@/pages/MyReports').then((m) => ({ default: m.MyReports }))
);
const ReportDetails = lazy(() =>
  import('@/pages/ReportDetails').then((m) => ({ default: m.ReportDetails }))
);
const Profile = lazy(() =>
  import('@/pages/Profile').then((m) => ({ default: m.Profile }))
);
const PrivacyPolicy = lazy(() =>
  import('@/pages/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicy }))
);
const Contact = lazy(() =>
  import('@/pages/Contact').then((m) => ({ default: m.Contact }))
);

const AdminDashboard = lazy(() =>
  import('@/pages/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const ManageReports = lazy(() =>
  import('@/pages/ManageReports').then((m) => ({ default: m.ManageReports }))
);
const ManageSuggestions = lazy(() =>
  import('@/pages/ManageSuggestions').then((m) => ({ default: m.ManageSuggestions }))
);
const ManageDepartments = lazy(() =>
  import('@/pages/ManageDepartments').then((m) => ({ default: m.ManageDepartments }))
);
const ManageAnnouncements = lazy(() =>
  import('@/pages/ManageAnnouncements').then((m) => ({ default: m.ManageAnnouncements }))
);
const AdminUsers = lazy(() =>
  import('@/pages/AdminUsers').then((m) => ({ default: m.AdminUsers }))
);
const AdminAnalytics = lazy(() =>
  import('@/pages/AdminAnalytics').then((m) => ({ default: m.AdminAnalytics }))
);
const AdminActivityLogs = lazy(() =>
  import('@/pages/AdminActivityLogs').then((m) => ({ default: m.AdminActivityLogs }))
);
const ManageAdmins = lazy(() =>
  import('@/pages/ManageAdmins').then((m) => ({ default: m.ManageAdmins }))
);
const AdminSettings = lazy(() =>
  import('@/pages/AdminSettings').then((m) => ({ default: m.AdminSettings }))
);

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
        <Suspense fallback={<PageLoadingSkeleton />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/contact" element={<Contact />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <UserDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/submit-report"
              element={
                <ProtectedRoute>
                  <SubmitReport />
                </ProtectedRoute>
              }
            />
            <Route
              path="/my-reports"
              element={
                <ProtectedRoute>
                  <MyReports />
                </ProtectedRoute>
              }
            />
            <Route
              path="/reports/:id"
              element={
                <ProtectedRoute>
                  <ReportDetails />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <AdminRoute requiredPermission="manageReports">
                  <ManageReports />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/suggestions"
              element={
                <AdminRoute requiredPermission="manageSuggestions">
                  <ManageSuggestions />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/departments"
              element={
                <AdminRoute requiredPermission="manageDepartments">
                  <ManageDepartments />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <AdminRoute requiredPermission="manageUsers">
                  <AdminUsers />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/announcements"
              element={
                <AdminRoute requiredPermission="manageAnnouncements">
                  <ManageAnnouncements />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/analytics"
              element={
                <AdminRoute requiredPermission="viewAnalytics">
                  <AdminAnalytics />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/activity-logs"
              element={
                <AdminRoute requiredPermission="viewActivityLogs">
                  <AdminActivityLogs />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/admins"
              element={
                <SuperAdminRoute>
                  <ManageAdmins />
                </SuperAdminRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <AdminRoute requiredPermission="manageSettings">
                  <AdminSettings />
                </AdminRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
        <Toaster position="top-right" richColors toastOptions={{ className: 'font-sans' }} />
      </BrowserRouter>
    </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
