import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    error: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

export const reportSubmissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    error: 'Report submission rate limit reached. Please wait a few minutes before submitting again.',
  },
});

export const apiGeneralLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  message: {
    error: 'Too many requests. Please slow down.',
  },
});
