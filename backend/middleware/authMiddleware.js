import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
      issuer: 'iskcon-voice-api',
    }
  );
}

export function signAttachmentToken({ attachmentId, reportId, userId }) {
  return jwt.sign(
    {
      purpose: 'attachment-download',
      attachmentId: String(attachmentId),
      reportId: String(reportId),
      userId: String(userId),
    },
    env.attachmentTokenSecret,
    {
      expiresIn: '120s',
      issuer: 'iskcon-voice-api',
    }
  );
}

export function verifyAttachmentToken(token) {
  const decoded = jwt.verify(token, env.attachmentTokenSecret, {
    issuer: 'iskcon-voice-api',
  });
  if (
    !decoded ||
    typeof decoded !== 'object' ||
    decoded.purpose !== 'attachment-download'
  ) {
    throw new ApiError(401, 'Invalid attachment access token.', 'INVALID_ATTACHMENT_TOKEN');
  }
  return decoded;
}

export async function requireAuth(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required.', 'UNAUTHORIZED');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication token missing.', 'UNAUTHORIZED');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret, { issuer: 'iskcon-voice-api' });
  } catch {
    throw new ApiError(401, 'Invalid or expired session. Please sign in again.', 'INVALID_TOKEN');
  }

  if (!decoded || typeof decoded !== 'object' || !decoded.sub) {
    throw new ApiError(401, 'Invalid authentication payload.', 'INVALID_TOKEN');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, 'Account not found.', 'UNAUTHORIZED');
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'Your account has been deactivated. Please contact an administrator.',
      'ACCOUNT_INACTIVE'
    );
  }

  req.user = user;
  next();
}

export function isAnyAdminRole(role) {
  return role === 'admin' || role === 'super_admin';
}

export function hasAdminPermission(user, permissionKey) {
  if (!user || !user.isActive) return false;
  if (user.role === 'super_admin') return true;
  if (user.role !== 'admin') return false;
  if (!permissionKey) return true;
  return Boolean(user.permissions?.[permissionKey]);
}

export function requireAdmin(req, _res, next) {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required.', 'UNAUTHORIZED');
  }
  if (!isAnyAdminRole(req.user.role)) {
    throw new ApiError(
      403,
      'Forbidden: administrator privileges required.',
      'FORBIDDEN_ADMIN_ONLY'
    );
  }
  next();
}

export function requireSuperAdmin(req, _res, next) {
  if (!req.user) {
    throw new ApiError(401, 'Authentication required.', 'UNAUTHORIZED');
  }
  if (req.user.role !== 'super_admin') {
    throw new ApiError(
      403,
      'Forbidden: Super Admin privileges required for this operation.',
      'FORBIDDEN_SUPER_ADMIN_ONLY'
    );
  }
  next();
}

export function requirePermission(permissionKey) {
  return (req, _res, next) => {
    if (!req.user) {
      throw new ApiError(401, 'Authentication required.', 'UNAUTHORIZED');
    }
    if (!isAnyAdminRole(req.user.role)) {
      throw new ApiError(
        403,
        'Forbidden: administrator privileges required.',
        'FORBIDDEN_ADMIN_ONLY'
      );
    }
    if (!hasAdminPermission(req.user, permissionKey)) {
      throw new ApiError(
        403,
        `Forbidden: missing required administrator permission (${permissionKey}).`,
        'FORBIDDEN_PERMISSION'
      );
    }
    next();
  };
}
