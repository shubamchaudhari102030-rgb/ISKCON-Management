import { Router } from 'express';
import {
  adminLogin,
  changePassword,
  forgotPassword,
  getMe,
  googleAuthCallback,
  googleAuthStart,
  googleAuthStatus,
  login,
  register,
  resetPassword,
  updateProfile,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updatePasswordSchema,
  updateProfileSchema,
} from '../utils/validators.js';

const router = Router();

router.post('/register', authRateLimiter, validateBody(registerSchema), register);
router.post('/login', authRateLimiter, validateBody(loginSchema), login);
router.post('/admin/login', authRateLimiter, validateBody(loginSchema), adminLogin);
router.post(
  '/forgot-password',
  authRateLimiter,
  validateBody(forgotPasswordSchema),
  forgotPassword
);
router.post(
  '/reset-password',
  authRateLimiter,
  validateBody(resetPasswordSchema),
  resetPassword
);
router.get('/me', requireAuth, getMe);
router.patch('/profile', requireAuth, validateBody(updateProfileSchema), updateProfile);
router.patch('/password', requireAuth, validateBody(updatePasswordSchema), changePassword);

router.get('/google/status', googleAuthStatus);
router.get('/google', googleAuthStart);
router.get('/google/callback', googleAuthCallback);

export default router;
