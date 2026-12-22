import { env, isEmailConfigured, isGoogleOAuthConfigured } from '../config/env.js';
import {
  completeGoogleOAuth,
  getGoogleAuthorizationUrl,
  loginAdmin,
  loginUser,
  registerUser,
  requestPasswordReset,
  resetPasswordWithToken,
  updateUserPassword,
  updateUserProfile,
} from '../services/authService.js';

export async function register(req, res) {
  const result = await registerUser(req.validatedBody);
  res.status(201).json(result);
}

export async function login(req, res) {
  const result = await loginUser(req.validatedBody);
  res.status(200).json(result);
}

export async function adminLogin(req, res) {
  const result = await loginAdmin(req.validatedBody);
  res.status(200).json(result);
}

export async function forgotPassword(req, res) {
  const result = await requestPasswordReset(req.validatedBody);
  res.status(200).json(result);
}

export async function resetPassword(req, res) {
  await resetPasswordWithToken(req.validatedBody);
  res.status(200).json({ message: 'Password reset successfully. You can now sign in.' });
}

export async function getMe(req, res) {
  res.status(200).json({ user: req.user.toJSON() });
}

export async function updateProfile(req, res) {
  const user = await updateUserProfile(req.user._id, req.validatedBody);
  res.status(200).json({ user });
}

export async function changePassword(req, res) {
  await updateUserPassword(req.user._id, req.validatedBody);
  res.status(200).json({ message: 'Password updated successfully.' });
}

export async function googleAuthStatus(_req, res) {
  res.status(200).json({
    enabled: isGoogleOAuthConfigured(),
    passwordResetEnabled: isEmailConfigured(),
  });
}

export async function googleAuthStart(req, res) {
  const nextPath =
    typeof req.query.next === 'string' ? req.query.next : '/my-reports';
  const authUrl = getGoogleAuthorizationUrl(nextPath);
  res.redirect(authUrl);
}

export async function googleAuthCallback(req, res) {
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const oauthError = typeof req.query.error === 'string' ? req.query.error : '';

  if (oauthError) {
    res.redirect(
      `${env.clientUrl}/auth/callback?error=${encodeURIComponent(
        'Google sign-in was cancelled or denied.'
      )}`
    );
    return;
  }

  if (!code) {
    res.redirect(
      `${env.clientUrl}/auth/callback?error=${encodeURIComponent(
        'Missing Google authorization code.'
      )}`
    );
    return;
  }

  try {
    const { token, nextPath } = await completeGoogleOAuth({ code, state });
    // Pass token via URL fragment (#token=...) so it never hits server access logs
    res.redirect(
      `${env.clientUrl}/auth/callback?next=${encodeURIComponent(nextPath)}#token=${encodeURIComponent(token)}`
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Google authentication failed.';
    res.redirect(
      `${env.clientUrl}/auth/callback?error=${encodeURIComponent(msg)}`
    );
  }
}
