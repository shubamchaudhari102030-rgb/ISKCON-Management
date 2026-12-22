import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import { env, isEmailConfigured, isGoogleOAuthConfigured } from '../config/env.js';
import { User } from '../models/User.js';
import { isAnyAdminRole, signAuthToken } from '../middleware/authMiddleware.js';
import { ApiError } from '../utils/ApiError.js';
import { sendPasswordResetEmail } from './emailService.js';

const BCRYPT_ROUNDS = 12;

function getOAuthClient() {
  if (!isGoogleOAuthConfigured()) {
    throw new ApiError(
      503,
      'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.',
      'GOOGLE_OAUTH_UNAVAILABLE'
    );
  }
  return new OAuth2Client(
    env.googleClientId,
    env.googleClientSecret,
    env.googleCallbackUrl
  );
}

function signOAuthState(nextPath) {
  const safeNext = nextPath && nextPath.startsWith('/') ? nextPath : '/my-reports';
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = Buffer.from(JSON.stringify({ next: safeNext, nonce })).toString('base64url');
  const sig = crypto
    .createHmac('sha256', env.jwtSecret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyOAuthState(stateParam) {
  if (!stateParam || typeof stateParam !== 'string' || !stateParam.includes('.')) {
    return '/my-reports';
  }
  const [payload, sig] = stateParam.split('.');
  const expected = crypto
    .createHmac('sha256', env.jwtSecret)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new ApiError(400, 'Invalid OAuth state parameter.', 'INVALID_OAUTH_STATE');
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof parsed.next === 'string' && parsed.next.startsWith('/')) {
      return parsed.next;
    }
  } catch {
    // ignore malformed payload fallback
  }
  return '/my-reports';
}

export async function registerUser({ fullName, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(
      409,
      'An account with this email already exists. Please sign in instead.',
      'EMAIL_EXISTS'
    );
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  // Role is strictly forced to 'user' on registration; never trust client input.
  const user = await User.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    passwordHash,
    authProvider: 'local',
    role: 'user',
    isActive: true,
  });

  const token = signAuthToken(user);
  return { user: user.toJSON(), token };
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !user.passwordHash) {
    throw new ApiError(
      401,
      'Invalid email or password. Please check your credentials.',
      'INVALID_CREDENTIALS'
    );
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(
      401,
      'Invalid email or password. Please check your credentials.',
      'INVALID_CREDENTIALS'
    );
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'Your account has been deactivated. Please contact an administrator.',
      'ACCOUNT_INACTIVE'
    );
  }

  const token = signAuthToken(user);
  return { user: user.toJSON(), token };
}

export async function loginAdmin({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !user.passwordHash) {
    throw new ApiError(
      401,
      'Invalid administrator email or password.',
      'INVALID_CREDENTIALS'
    );
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(
      401,
      'Invalid administrator email or password.',
      'INVALID_CREDENTIALS'
    );
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'Administrator account is deactivated.',
      'ACCOUNT_INACTIVE'
    );
  }

  if (!isAnyAdminRole(user.role)) {
    throw new ApiError(
      403,
      'Access denied: administrator privileges are required for this portal. Please use the community user login.',
      'FORBIDDEN_ADMIN_ONLY'
    );
  }

  const token = signAuthToken(user);
  return { user: user.toJSON(), token };
}

export async function requestPasswordReset({ email }) {
  if (!env.isTest && !isEmailConfigured()) {
    throw new ApiError(
      503,
      'Password reset email service (SMTP) is not configured on the server. Add SMTP_HOST, SMTP_USER, and SMTP_PASS to backend/.env.',
      'SMTP_NOT_CONFIGURED'
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (user && user.isActive && user.authProvider === 'local') {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');

    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const resetUrl = `${env.clientUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
    await sendPasswordResetEmail({
      toEmail: user.email,
      fullName: user.fullName,
      resetUrl,
    });
  }

  return {
    message:
      'If an email/password account matches that address, password reset instructions have been sent.',
  };
}

export async function resetPasswordWithToken({ token, newPassword }) {
  const tokenHash = crypto.createHash('sha256').update(token.trim()).digest('hex');

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt +passwordHash');

  if (!user) {
    throw new ApiError(
      400,
      'Password reset link is invalid or has expired. Please request a new reset email.',
      'INVALID_RESET_TOKEN'
    );
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated.', 'ACCOUNT_INACTIVE');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.resetPasswordTokenHash = null;
  user.resetPasswordExpiresAt = null;
  await user.save();
}

export function getGoogleAuthorizationUrl(nextPath) {
  const oauthClient = getOAuthClient();
  const state = signOAuthState(nextPath);
  return oauthClient.generateAuthUrl({
    access_type: 'offline',
    prompt: 'select_account',
    scope: ['openid', 'email', 'profile'],
    state,
  });
}

export async function completeGoogleOAuth({ code, state }) {
  const oauthClient = getOAuthClient();
  const nextPath = verifyOAuthState(state);

  const { tokens } = await oauthClient.getToken(code);
  if (!tokens.id_token) {
    throw new ApiError(401, 'Google authentication failed to return an ID token.');
  }

  const ticket = await oauthClient.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.googleClientId,
  });
  const payload = ticket.getPayload();
  if (!payload || !payload.email || !payload.email_verified) {
    throw new ApiError(401, 'Verified Google email address is required.');
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  const googleId = payload.sub;
  const displayName = (payload.name || normalizedEmail.split('@')[0] || 'Devotee').slice(0, 120);

  let user = await User.findOne({ $or: [{ googleId }, { email: normalizedEmail }] });

  if (!user) {
    user = await User.create({
      fullName: displayName,
      email: normalizedEmail,
      authProvider: 'google',
      googleId,
      role: 'user',
      isActive: true,
    });
  } else {
    if (!user.isActive) {
      throw new ApiError(
        403,
        'Your account has been deactivated. Please contact an administrator.'
      );
    }
    if (!user.googleId) {
      user.googleId = googleId;
      await user.save();
    }
  }

  const token = signAuthToken(user);
  return { token, nextPath, user: user.toJSON() };
}

export async function updateUserProfile(userId, { fullName }) {
  const user = await User.findByIdAndUpdate(
    userId,
    { fullName: fullName.trim() },
    { returnDocument: 'after', runValidators: true }
  );
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }
  return user.toJSON();
}

export async function updateUserPassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User account not found.');
  }
  if (!user.passwordHash) {
    throw new ApiError(
      400,
      'Password updates are available only for email/password accounts.'
    );
  }

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();
}
