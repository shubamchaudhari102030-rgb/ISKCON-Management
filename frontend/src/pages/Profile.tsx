import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Calendar, KeyRound, Loader2, LogOut, Mail, Shield, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { useAuth } from '@/contexts/AuthContext';
import { formatDateShort, getInitials } from '@/utils/format';
import { passwordChangeSchema, profileUpdateSchema } from '@/utils/validation';

type ProfileNameValues = z.infer<typeof profileUpdateSchema>;
type PasswordChangeValues = z.infer<typeof passwordChangeSchema>;

export function Profile() {
  const { user, isAdmin, isSuperAdmin, updateProfileName, updatePassword, signOut } =
    useAuth();
  const navigate = useNavigate();

  const [savingName, setSavingName] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const nameForm = useForm<ProfileNameValues>({
    resolver: zodResolver(profileUpdateSchema),
    values: {
      fullName: user?.fullName ?? '',
    },
  });

  const passwordForm = useForm<PasswordChangeValues>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const handleSaveName = async (values: ProfileNameValues) => {
    setSavingName(true);
    const { error } = await updateProfileName(values.fullName);
    setSavingName(false);

    if (error) {
      toast.error(error);
      return;
    }
    toast.success('Profile updated.');
  };

  const handlePasswordChange = async (values: PasswordChangeValues) => {
    setSavingPassword(true);
    const { error } = await updatePassword(
      values.currentPassword,
      values.newPassword
    );
    setSavingPassword(false);

    if (error) {
      toast.error(error);
      return;
    }
    passwordForm.reset();
    toast.success('Password updated successfully.');
  };

  const handleLogout = () => {
    signOut();
    toast.success('Signed out securely.');
    navigate('/');
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        <div className="card-elevated p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5EAE6] pb-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1B4332] text-lg font-bold text-[#D4AF37]">
                {getInitials(user?.fullName ?? user?.email)}
              </div>
              <div>
                <h1 className="font-serif text-2xl font-bold text-[#1B4332]">
                  {user?.fullName || 'Community Member'}
                </h1>
                <p className="text-sm text-[#6B7280]">{user?.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F1EC] px-2.5 py-0.5 text-xs font-semibold text-[#1B4332]">
                    <Shield className="h-3 w-3" aria-hidden="true" />
                    {isSuperAdmin
                      ? 'Super Admin'
                      : isAdmin
                        ? 'Administrator'
                        : 'Community Member'}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F8FAF8] px-2.5 py-0.5 text-xs text-[#6B7280]">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    Joined {formatDateShort(user?.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-xs font-semibold text-[#DC2626] transition hover:bg-red-100"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>

          <form
            onSubmit={nameForm.handleSubmit(handleSaveName)}
            className="mt-6 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                  <input
                    type="text"
                    {...nameForm.register('fullName')}
                    className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] py-2.5 pl-9 pr-3 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </div>
                {nameForm.formState.errors.fullName ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {nameForm.formState.errors.fullName.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                  Email Address (Verified)
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#6B7280]" />
                  <input
                    type="email"
                    disabled
                    value={user?.email ?? ''}
                    className="w-full cursor-not-allowed rounded-xl border border-[#E5EAE6] bg-gray-100 py-2.5 pl-9 pr-3 text-sm text-[#6B7280]"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-[#6B7280]">
                Sign-in method:{' '}
                <span className="font-semibold capitalize text-[#1F2937]">
                  {user?.authProvider === 'google' ? 'Google OAuth' : 'Email & Password'}
                </span>
              </p>
              <button
                type="submit"
                disabled={savingName}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#23533F] disabled:opacity-60"
              >
                {savingName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Save Profile
              </button>
            </div>
          </form>
        </div>

        {user?.authProvider === 'local' ? (
          <div className="card-elevated p-6 sm:p-8">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#1F2937]">
              <KeyRound className="h-4 w-4 text-[#52796F]" aria-hidden="true" />
              Update Password
            </h2>
            <p className="mt-1 text-xs text-[#6B7280]">
              Verify your current password and choose a strong new password (minimum 8
              characters with letters and numbers).
            </p>
            <form
              onSubmit={passwordForm.handleSubmit(handlePasswordChange)}
              className="mt-4 grid gap-4 sm:grid-cols-3"
            >
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                  Current Password
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  {...passwordForm.register('currentPassword')}
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
                {passwordForm.formState.errors.currentPassword ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {passwordForm.formState.errors.currentPassword.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                  New Password
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  {...passwordForm.register('newPassword')}
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
                {passwordForm.formState.errors.newPassword ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {passwordForm.formState.errors.newPassword.message}
                  </p>
                ) : null}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1F2937]">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  {...passwordForm.register('confirmPassword')}
                  className="w-full rounded-xl border border-[#E5EAE6] bg-[#F8FAF8] px-3.5 py-2.5 text-sm text-[#1F2937] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
                {passwordForm.formState.errors.confirmPassword ? (
                  <p className="mt-1 text-xs text-[#DC2626]">
                    {passwordForm.formState.errors.confirmPassword.message}
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-3 flex justify-end">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#1B4332] bg-white px-5 py-2.5 text-xs font-semibold text-[#1B4332] transition hover:bg-[#F2F7F4] disabled:opacity-60"
                >
                  {savingPassword ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Update Password
                </button>
              </div>
            </form>
          </div>
        ) : null}
      </div>
    </PublicLayout>
  );
}
