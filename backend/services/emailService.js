import nodemailer from 'nodemailer';
import { env, isEmailConfigured } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

let testMailerHook = null;

export function setTestMailerHook(fn) {
  testMailerHook = fn;
}

export async function sendPasswordResetEmail({ toEmail, fullName, resetUrl }) {
  if (env.isTest && typeof testMailerHook === 'function') {
    await testMailerHook({ toEmail, fullName, resetUrl });
    return;
  }

  if (!isEmailConfigured()) {
    throw new ApiError(
      503,
      'Password reset email service (SMTP) is not configured. Add SMTP_HOST, SMTP_USER, and SMTP_PASS to backend/.env.',
      'SMTP_NOT_CONFIGURED'
    );
  }

  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

  await transporter.sendMail({
    from: env.smtpFrom,
    to: toEmail,
    subject: 'ISKCON VOICE – Password Reset Request',
    text: [
      `Hare Krishna ${fullName || 'Devotee'},`,
      '',
      'We received a request to reset your password for your ISKCON VOICE account.',
      'Use the secure link below within 15 minutes to set a new password:',
      resetUrl,
      '',
      'If you did not request this reset, you can safely ignore this message.',
    ].join('\n'),
  });
}
