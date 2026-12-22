import dotenv from 'dotenv';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest,
  port: Number(process.env.PORT) || 5000,
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, ''),
  backendUrl: (process.env.BACKEND_URL || `http://localhost:${Number(process.env.PORT) || 5000}`).replace(/\/$/, ''),
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret:
    process.env.JWT_SECRET ||
    (isTest
      ? 'test-only-jwt-secret-key-do-not-use-in-production'
      : process.env.NODE_ENV === 'production'
        ? ''
        : 'dev-only-jwt-secret-change-in-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  attachmentTokenSecret:
    process.env.ATTACHMENT_TOKEN_SECRET ||
    process.env.JWT_SECRET ||
    (isTest
      ? 'test-only-attachment-secret-do-not-use-in-production'
      : process.env.NODE_ENV === 'production'
        ? ''
        : 'dev-only-attachment-secret-change-in-production'),
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  googleCallbackUrl:
    process.env.GOOGLE_CALLBACK_URL ||
    `${(process.env.BACKEND_URL || `http://localhost:${Number(process.env.PORT) || 5000}`).replace(/\/$/, '')}/api/auth/google/callback`,
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpSecure: process.env.SMTP_SECURE === 'true',
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  smtpFrom: process.env.SMTP_FROM || 'ISKCON VOICE <noreply@iskconvoice.org>',
  initialSuperAdminEmail: (process.env.INITIAL_SUPER_ADMIN_EMAIL || '').trim().toLowerCase(),
  initialSuperAdminPassword: process.env.INITIAL_SUPER_ADMIN_PASSWORD || '',
  initialSuperAdminName: process.env.INITIAL_SUPER_ADMIN_NAME || 'ISKCON Super Admin',
};

export function validateProductionEnv() {
  if (env.isProduction) {
    if (!env.mongodbUri) {
      throw new Error('MONGODB_URI is required in production.');
    }
    if (!env.jwtSecret || env.jwtSecret.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters in production.');
    }
    if (!env.attachmentTokenSecret || env.attachmentTokenSecret.length < 32) {
      throw new Error('ATTACHMENT_TOKEN_SECRET must be at least 32 characters in production.');
    }
  }
}

export function isGoogleOAuthConfigured() {
  return Boolean(env.googleClientId && env.googleClientSecret && env.googleCallbackUrl);
}

export function isEmailConfigured() {
  return Boolean(env.smtpHost && env.smtpUser && env.smtpPass);
}
